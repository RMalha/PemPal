#!/usr/bin/env node
/**
 * PEMPal — atualização da base de medicamentos a partir do Infarmed
 * ================================================================
 * Descarrega o "allPackages.xls" da Pesquisa do Medicamento do Infarmed (ou lê
 * um ficheiro do disco), compara-o com a base que está dentro do pempal.html e,
 * se houver diferenças, reescreve as constantes MEDS / PRETTY / COMBOS e a data
 * MEDS_UPDATED_AT. Cada alteração fica numa linha de tools/registo-infarmed.txt,
 * que serve também para se perceber de quanto em quanto tempo o Infarmed muda
 * os dados.
 *
 * Utilização (dentro da pasta PEMPal):
 *   npm run atualizar-base                               descarrega e atualiza
 *   node tools/update-infarmed.js --dry-run              compara, não escreve nada
 *   node tools/update-infarmed.js --file allPackages.xls usa um ficheiro local
 *   node tools/update-infarmed.js --forcar               ignora o travão de segurança
 *
 * Travão de segurança: se a base nova tiver menos de 90% das substâncias ou das
 * apresentações da atual, ou se faltarem as colunas dos preços, o programa pára
 * sem escrever nada — é sinal de que o Infarmed mudou o ficheiro e convém olhar.
 *
 * O botão de exportação do Infarmed (form:export-all-button) é um formulário
 * JSF/PrimeFaces: primeiro pede-se a página, para obter o cookie de sessão e o
 * javax.faces.ViewState, e só depois se submete o formulário.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { jsonParaScript } = require('./json-para-script.js');
const { trocasDeDosagem } = require('./conferir-base.js');

const ROOT = path.join(__dirname, '..');
const HTML_FILE = path.join(ROOT, 'pempal.html');
const REGISTO = path.join(__dirname, 'registo-infarmed.txt');

const INFARMED_URL =
  process.env.INFARMED_URL ||
  'https://extranet.infarmed.pt/CITS-pesquisamedicamento-fo/pesquisaMedicamento.jsf';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

// A base nova tem de ter pelo menos esta fração da atual para ser aceite.
const MINIMO_FACE_A_ATUAL = 0.9;

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

// Normalização usada como chave: minúsculas, sem acentos, espaços colapsados.
// TEM de coincidir com normalizePt() do pempal.html, senão as chaves deixam de
// casar com as tabelas de equivalência e de interações.
function normalizePt(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function titleCasePt(s) {
  const str = String(s || '').trim().toLowerCase();
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// "1,25" e "1.25" → 1.25 ; vazio/inválido → null
function toNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const n = parseFloat(String(v).replace(/\s|€/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function round2(v) {
  return v === null ? null : Math.round(v * 100) / 100;
}

/* ------------------------------------------------------------------ */
/* 1) Obter o ficheiro Excel                                           */
/* ------------------------------------------------------------------ */

function cookiesFrom(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return raw.map((c) => c.split(';')[0]).join('; ');
}

// Um .xlsx começa por "PK"; um .xls antigo (o que o Infarmed envia) por D0 CF 11 E0.
function pareceExcel(buf) {
  return buf.slice(0, 2).toString() === 'PK' || buf.slice(0, 4).toString('hex') === 'd0cf11e0';
}

async function fetchInfarmedWorkbook() {
  // Passo 1: pedir a página, para obter o cookie de sessão e o ViewState.
  const page = await fetch(INFARMED_URL, { headers: { 'User-Agent': USER_AGENT } });
  if (!page.ok) throw new Error(`O pedido da página falhou (HTTP ${page.status}).`);
  const cookie = cookiesFrom(page);
  const html = await page.text();

  const vs = html.match(/name="javax\.faces\.ViewState"[^>]*value="([^"]+)"/i);
  if (!vs) {
    throw new Error(
      'Não foi encontrado o javax.faces.ViewState na página do Infarmed — ' +
        'o formulário deve ter mudado. Use --file com o Excel descarregado à mão.'
    );
  }
  const acao = html.match(/<form[^>]*id="form"[^>]*action="([^"]+)"/i);
  const destino = acao ? new URL(acao[1].replace(/&amp;/g, '&'), INFARMED_URL).href : INFARMED_URL;

  // Passo 2: submeter o formulário como se se carregasse no botão de exportação.
  const res = await fetch(destino, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': USER_AGENT,
      Referer: INFARMED_URL,
      Cookie: cookie,
    },
    body: new URLSearchParams({
      form: 'form',
      'form:export-all-button': 'form:export-all-button',
      'javax.faces.ViewState': vs[1],
    }),
  });
  if (!res.ok) throw new Error(`O pedido de exportação falhou (HTTP ${res.status}).`);

  const buf = Buffer.from(await res.arrayBuffer());
  if (!pareceExcel(buf)) {
    throw new Error(
      `A resposta não é um ficheiro Excel (content-type: ${res.headers.get('content-type') || '?'}). ` +
        'Use --file com o Excel descarregado à mão.'
    );
  }
  return buf;
}

/* ------------------------------------------------------------------ */
/* 2) Interpretar o Excel                                              */
/* ------------------------------------------------------------------ */

// As colunas do Infarmed já mudaram de nome ao longo do tempo; em vez de
// posições fixas, procura-se cada campo por palavras-chave no cabeçalho.
// A ordem dentro de cada lista importa: usa-se o primeiro padrão que encontrar
// coluna. Ex.: "Preço (PVP)" tem de ser testado antes de "PVP Notificado", que
// vem frequentemente vazio.
const COLUMN_MATCHERS = {
  nome: [/^nome do medicamento/, /^medicamento$/, /^nome$/],
  dci: [/substancia ativa/, /substancia activa/, /^dci/],
  dosagem: [/^dosagem/, /^dose$/],
  forma: [/forma farmaceutica/, /^forma$/],
  apresentacao: [/tamanho da embalagem/, /^embalagem/, /^apresentacao/],
  estado: [/^comerc/, /estado.*aim/, /^estado/],
  pvp: [/^preco \(pvp\)/, /^preco$/, /preco de venda ao publico/, /^pvp(?!.*notificado)/],
  utente: [/^preco utente/, /encargo.*utente(?!.*pension)/, /preco.*utente(?!.*pension)/],
  pensionista: [/^preco pensionista/, /encargo.*pension/, /preco.*pension/],
  generico: [/^generico/],
};
const COLUNAS_OBRIGATORIAS = ['nome', 'dci', 'dosagem', 'forma', 'apresentacao', 'estado', 'pvp', 'utente', 'pensionista'];

function findHeaderRow(rows) {
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const cells = rows[i].map((c) => normalizePt(c));
    const temMed = cells.some((c) => /medicamento|^nome/.test(c));
    const temDose = cells.some((c) => /dosagem|substancia ativa|^dci/.test(c));
    if (temMed && temDose) return i;
  }
  return -1;
}

function mapColumns(headerCells) {
  const norm = headerCells.map((c) => normalizePt(c));
  const idx = {};
  for (const [field, patterns] of Object.entries(COLUMN_MATCHERS)) {
    for (const p of patterns) {
      const i = norm.findIndex((c) => p.test(c));
      if (i >= 0) { idx[field] = i; break; }
    }
  }
  return idx;
}

function parseWorkbook(buf) {
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: false });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });

  const h = findHeaderRow(rows);
  if (h < 0) {
    throw new Error(
      'Não foi identificada a linha de cabeçalho no Excel. ' +
        'Verifique o ficheiro ou ajuste COLUMN_MATCHERS.'
    );
  }
  const idx = mapColumns(rows[h]);
  const emFalta = COLUNAS_OBRIGATORIAS.filter((f) => idx[f] === undefined);
  if (emFalta.length) {
    throw new Error(
      `Colunas não encontradas no Excel: ${emFalta.join(', ')}.\n` +
        `Cabeçalho lido: ${rows[h].join(' | ')}`
    );
  }

  const get = (row, field) =>
    idx[field] === undefined ? '' : String(row[idx[field]] ?? '').trim();

  // Separa uma associação nos seus componentes pelo «+», mas só fora de parênteses:
  // «Insulina humana (solúvel + isofânica)» é uma substância só, não duas.
  const partirDci = (txt) => {
    const partes = [];
    let nivel = 0, atual = '';
    for (const ch of String(txt)) {
      if (ch === '(') nivel++;
      else if (ch === ')') nivel = Math.max(0, nivel - 1);
      if (ch === '+' && nivel === 0) { partes.push(atual.trim()); atual = ''; }
      else atual += ch;
    }
    partes.push(atual.trim());
    return partes.filter(Boolean);
  };

  // Agrega por substância ativa (chave normalizada).
  const porChave = new Map();
  let ignoradas = 0;

  for (let r = h + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || !row.length) continue;

    const dciRaw = get(row, 'dci');
    const nome = get(row, 'nome');
    if (!dciRaw || !nome) { ignoradas++; continue; }

    // Só entram medicamentos efetivamente disponíveis no mercado.
    const estado = normalizePt(get(row, 'estado'));
    if (estado && !/autorizado|comercializ/.test(estado)) { ignoradas++; continue; }
    if (/nao comercializ/.test(estado)) { ignoradas++; continue; }

    const partes = partirDci(dciRaw).map((x) => normalizePt(x)).filter(Boolean);
    if (!partes.length) { ignoradas++; continue; }
    const key = partes.join(' + ');

    if (!porChave.has(key)) {
      porChave.set(key, {
        key,
        dci: partirDci(dciRaw).map((x) => titleCasePt(x)).join(' + '),
        comp: partes,
        apres: [],
        vistos: new Set(),
      });
    }
    const entry = porChave.get(key);

    const apres = [
      nome,
      get(row, 'forma'),
      get(row, 'dosagem'),
      get(row, 'apresentacao'),
      round2(toNumber(get(row, 'pvp'))),
      round2(toNumber(get(row, 'utente'))),
      round2(toNumber(get(row, 'pensionista'))),
    ];
    // O Infarmed repete a mesma apresentação por titular/AIM; deduplicar.
    const sig = apres.slice(0, 4).join('|');
    if (entry.vistos.has(sig)) continue;
    entry.vistos.add(sig);
    entry.apres.push(apres);
  }

  const MEDS = [...porChave.values()]
    .filter((e) => e.apres.length)
    .sort((a, b) => a.key.localeCompare(b.key, 'pt'))
    .map((e) => [e.key, e.dci, e.comp, e.apres]);

  const PRETTY = {};
  for (const [key, dci, comp] of MEDS) {
    PRETTY[key] = dci;
    comp.forEach((c, i) => {
      if (!PRETTY[c]) PRETTY[c] = titleCasePt(partirDci(dci)[i] || c);
    });
  }

  const COMBOS = MEDS.filter(([, , comp]) => comp.length > 1).map(([key, dci, comp]) => [
    key,
    { display: dci, parts: comp },
  ]);

  return { MEDS, PRETTY, COMBOS, ignoradas };
}

/* ------------------------------------------------------------------ */
/* 3) Comparar com a base que está no pempal.html                      */
/* ------------------------------------------------------------------ */

function lerConst(html, name) {
  const m = html.match(new RegExp(`^[ \\t]*const ${name} = (.*);[ \\t]*\\r?$`, 'm'));
  if (!m) throw new Error(`const ${name} não encontrada em pempal.html`);
  return JSON.parse(m[1]);
}

const contarApres = (meds) => meds.reduce((n, m) => n + m[3].length, 0);

function comparar(antiga, nova) {
  const mapa = (meds) => {
    const o = new Map();
    for (const [key, , , apres] of meds) {
      for (const a of apres) o.set(key + '|' + a.slice(0, 4).join('|'), JSON.stringify(a.slice(4)));
    }
    return o;
  };
  const A = mapa(antiga);
  const N = mapa(nova);
  let precoDiferente = 0, sairam = 0, entraram = 0;
  for (const [k, v] of A) {
    if (!N.has(k)) sairam++;
    else if (N.get(k) !== v) precoDiferente++;
  }
  for (const k of N.keys()) if (!A.has(k)) entraram++;

  const chavesA = new Set(antiga.map((m) => m[0]));
  const chavesN = new Set(nova.map((m) => m[0]));
  return {
    precoDiferente,
    sairam,
    entraram,
    substSairam: [...chavesA].filter((k) => !chavesN.has(k)),
    substEntraram: [...chavesN].filter((k) => !chavesA.has(k)),
  };
}

/* ------------------------------------------------------------------ */
/* 4) Escrever os resultados                                           */
/* ------------------------------------------------------------------ */

// Substitui uma linha "        const NOME = ...;" preservando a indentação.
function replaceConstLine(html, name, valueJson, kind = 'const') {
  const re = new RegExp(`^([ \\t]*)${kind} ${name} = .*$`, 'm');
  if (!re.test(html)) throw new Error(`${kind} ${name} não encontrada em pempal.html`);
  return html.replace(re, (m, indent) => `${indent}${kind} ${name} = ${valueJson};`);
}

function acrescentarAoRegisto(linha) {
  if (!fs.existsSync(REGISTO)) {
    fs.writeFileSync(
      REGISTO,
      'Registo das alterações à base do Infarmed dentro do pempal.html.\n' +
        'Só fica uma linha quando os dados mudaram; as datas mostram o ritmo a que o Infarmed os altera.\n\n'
    );
  }
  fs.appendFileSync(REGISTO, linha + '\n');
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const forcar = args.includes('--forcar');
  const fileIdx = args.indexOf('--file');
  const localFile = fileIdx >= 0 ? args[fileIdx + 1] : null;

  let buf;
  if (localFile) {
    console.log(`A ler ${localFile}…`);
    buf = fs.readFileSync(localFile);
  } else {
    console.log('A descarregar o allPackages do Infarmed…');
    buf = await fetchInfarmedWorkbook();
  }

  const { MEDS, PRETTY, COMBOS, ignoradas } = parseWorkbook(buf);
  const nApres = contarApres(MEDS);
  console.log(
    `Base nova: ${MEDS.length} substâncias, ${nApres} apresentações, ` +
      `${COMBOS.length} associações (${ignoradas} linhas não comercializadas ou vazias, postas de parte).`
  );

  let html = fs.readFileSync(HTML_FILE, 'utf8');
  const antiga = lerConst(html, 'MEDS');
  const aApres = contarApres(antiga);
  console.log(`Base atual do pempal.html: ${antiga.length} substâncias, ${aApres} apresentações.`);

  if (JSON.stringify(antiga) === JSON.stringify(MEDS)) {
    console.log('\nSem alterações: o pempal.html já tem estes dados.');
    return;
  }

  const d = comparar(antiga, MEDS);
  console.log(
    `\nDiferenças: ${d.precoDiferente} apresentações com preço diferente, ` +
      `${d.sairam} saíram, ${d.entraram} entraram.`
  );
  if (d.substSairam.length) console.log(`Substâncias que saíram (${d.substSairam.length}): ${d.substSairam.join('; ')}`);
  if (d.substEntraram.length) console.log(`Substâncias que entraram (${d.substEntraram.length}): ${d.substEntraram.join('; ')}`);
  // Só mostra: à mão, quem corre isto é que decide. No GitHub, quem pára é o conferir-base.js.
  const trocas = trocasDeDosagem(antiga, MEDS);
  if (trocas.length) console.log(`\nDOSAGENS TROCADAS (${trocas.length}), confirme no Infarmed antes de publicar:\n  ${trocas.join('\n  ')}`);

  const poucas =
    MEDS.length < antiga.length * MINIMO_FACE_A_ATUAL || nApres < aApres * MINIMO_FACE_A_ATUAL;
  if (poucas && !forcar) {
    throw new Error(
      'Travão de segurança: a base nova é muito mais pequena do que a atual, por isso nada foi escrito. ' +
        'Veja o ficheiro do Infarmed; se estiver certo, repita com --forcar.'
    );
  }

  if (dryRun) {
    console.log('\n--dry-run: nada foi escrito.');
    return;
  }

  const agora = new Date();
  html = replaceConstLine(html, 'MEDS', jsonParaScript(MEDS));
  html = replaceConstLine(html, 'PRETTY', jsonParaScript(PRETTY));
  html = replaceConstLine(html, 'COMBOS', jsonParaScript(COMBOS));
  html = replaceConstLine(html, 'MEDS_UPDATED_AT', String(agora.getTime()), 'let');
  fs.writeFileSync(HTML_FILE, html);
  console.log(`\nAtualizado ${HTML_FILE}`);

  acrescentarAoRegisto(
    `${agora.toISOString().slice(0, 10)} | ${MEDS.length} substâncias, ${nApres} apresentações | ` +
      `preço diferente: ${d.precoDiferente} | saíram: ${d.sairam} | entraram: ${d.entraram}`
  );
  console.log(`Linha acrescentada a ${REGISTO}`);
}

if (require.main === module) {
  main().catch((e) => {
    console.error('\n[ERRO] ' + e.message);
    console.error(
      '\nSe o descarregamento automático falhar, descarregue o Excel a partir de\n' +
        'https://www.infarmed.pt/web/infarmed/servicos-on-line/pesquisa-do-medicamento\n' +
        '(botão de exportação) e corra:  node tools/update-infarmed.js --file <ficheiro>'
    );
    process.exit(1);
  });
}

module.exports = { parseWorkbook, fetchInfarmedWorkbook, comparar, normalizePt };
