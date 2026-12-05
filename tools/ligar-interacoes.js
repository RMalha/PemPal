#!/usr/bin/env node
/**
 * Acrescenta ao pempal.html as interações de substâncias que ainda não estavam ligadas
 * aos ficheiros de origem (dados-fonte/Interações/InteraçõesNovo.xlsx).
 *
 *   node tools/ligar-interacoes.js             acrescenta e grava
 *   node tools/ligar-interacoes.js --dry-run   só mostra o que mudaria
 *
 * O que liga a quê está em tools/interacoes-nomes.json:
 *   - "nomes":  substância do PEMPal -> nomes ingleses na origem;
 *   - "novas":  as substâncias a tratar por este programa;
 *   - "frases": frase inglesa (#1 = Drug 1, #2 = Drug 2) -> modelo em INTER_TMPL.
 *
 * Para cada substância de "novas":
 *   - um par que ainda não existe é acrescentado;
 *   - um par que já existe mas não tinha descrição ou gravidade recebe a que faltava;
 *   - o que já estava preenchido nunca é alterado.
 * Pode correr-se as vezes que for preciso: à segunda já não há nada a acrescentar.
 *
 * A pasta dados-fonte não vai para o GitHub, por isso este programa só corre
 * no computador onde esses ficheiros estão.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const HTML_FILE = path.join(RAIZ, 'pempal.html');
const CONFIG = path.join(__dirname, 'interacoes-nomes.json');
const ORIGEM = path.join(RAIZ, 'dados-fonte', 'Interações', 'InteraçõesNovo.xlsx');
const NIVEL = { major: 0, moderate: 1, minor: 2 }; // 3 = «Não classificada»

function lerConst(html, name) {
  const m = html.match(new RegExp(`^[ \\t]*const ${name} = (.*)$`, 'm'));
  if (!m) throw new Error(`const ${name} não encontrada em pempal.html`);
  return JSON.parse(m[1].slice(0, m[1].lastIndexOf(';')));
}

function escreverConst(html, name, valor) {
  const re = new RegExp(`^([ \\t]*)const ${name} = .*$`, 'm');
  if (!re.test(html)) throw new Error(`const ${name} não encontrada em pempal.html`);
  return html.replace(re, (m, ind) => `${ind}const ${name} = ${JSON.stringify(valor)};`);
}

const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Troca os dois nomes por #1 e #2 (o mais comprido primeiro, para um não ficar dentro do outro).
function padraoDaFrase(texto, d1, d2) {
  const subs = [[d1, '#1'], [d2, '#2']].sort((x, y) => y[0].length - x[0].length);
  let o = texto;
  for (const [nome, marca] of subs) o = o.replace(new RegExp(escRe(nome), 'g'), marca);
  return o;
}

function main() {
  const dryRun = process.argv.includes('--dry-run');
  if (!fs.existsSync(ORIGEM)) {
    throw new Error(`Não encontrei ${ORIGEM}. Este programa precisa dos ficheiros de origem das interações.`);
  }
  const XLSX = require('xlsx');
  const cfg = JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
  let html = fs.readFileSync(HTML_FILE, 'utf8');
  const MEDS = lerConst(html, 'MEDS');
  const SUBST = lerConst(html, 'INTER_SUBST');
  const TMPL = lerConst(html, 'INTER_TMPL');
  const PAIRS = lerConst(html, 'INTER_PAIRS');

  const naBase = new Set();
  MEDS.forEach((m) => m[2].forEach((c) => naBase.add(c)));

  // Índices das substâncias; as novas entram no fim da lista.
  const idx = new Map(SUBST.map((s, i) => [s, i]));
  const novas = new Set();
  for (const pt of cfg.novas) {
    if (!cfg.nomes[pt]) throw new Error(`"${pt}" está em "novas" mas não tem nomes em "nomes".`);
    if (!naBase.has(pt) && !idx.has(pt)) {
      console.log(`  (ignorada: "${pt}" não existe na base do Infarmed)`);
      continue;
    }
    if (!idx.has(pt)) { idx.set(pt, SUBST.length); SUBST.push(pt); }
    novas.add(idx.get(pt));
  }

  // nome inglês (minúsculas) -> substâncias do PEMPal
  const donos = new Map();
  for (const [pt, ens] of Object.entries(cfg.nomes)) {
    if (!idx.has(pt)) continue;
    ens.forEach((en, ordem) => {
      const k = en.toLowerCase();
      if (!donos.has(k)) donos.set(k, []);
      donos.get(k).push([idx.get(pt), ordem]);
    });
  }

  console.log('A ler as folhas de origem…');
  const wb = XLSX.read(fs.readFileSync(ORIGEM), { type: 'buffer' });
  const folha = (n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' }).slice(1);
  const desc = folha('Interações');
  const niv = folha('Interações2');

  const chave = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  // Para cada par com pelo menos uma substância nova: a melhor descrição e a gravidade mais alta.
  const cand = new Map(); // chave -> { desc: [prioridade, ti, idxDeA] | null, lv }
  const obter = (k) => { if (!cand.has(k)) cand.set(k, { desc: null, lv: 3 }); return cand.get(k); };
  const frasesDesconhecidas = new Map();

  for (const r of desc) {
    const d1 = String(r[0]).trim(), d2 = String(r[1]).trim(), texto = String(r[2]).trim();
    const o1 = donos.get(d1.toLowerCase()), o2 = donos.get(d2.toLowerCase());
    if (!o1 || !o2) continue;
    let pad = null;
    for (const [i, pi] of o1) for (const [j, pj] of o2) {
      if (i === j || (!novas.has(i) && !novas.has(j))) continue;
      if (pad === null) pad = padraoDaFrase(texto, d1, d2);
      const ti = cfg.frases[pad];
      if (ti === undefined) { frasesDesconhecidas.set(pad, (frasesDesconhecidas.get(pad) || 0) + 1); continue; }
      const c = obter(chave(i, j));
      const prio = pi + pj; // os nomes vêm por ordem de preferência no ficheiro de configuração
      if (!c.desc || prio < c.desc[0]) c.desc = [prio, ti, i]; // {A} = Drug 1
    }
  }
  for (const r of niv) {
    const o1 = donos.get(String(r[0]).trim().toLowerCase()), o2 = donos.get(String(r[1]).trim().toLowerCase());
    if (!o1 || !o2) continue;
    const lv = NIVEL[String(r[2]).trim().toLowerCase()];
    for (const [i] of o1) for (const [j] of o2) {
      if (i === j || (!novas.has(i) && !novas.has(j))) continue;
      const c = obter(chave(i, j));
      if (lv !== undefined && lv < c.lv) c.lv = lv;
    }
  }

  const pos = new Map(PAIRS.map((p, n) => [chave(p[0], p[1]), n]));
  const porSubst = new Map(); // idx -> { novos, descricao, gravidade }
  const conta = (i, campo) => {
    if (!novas.has(i)) return;
    if (!porSubst.has(i)) porSubst.set(i, { novos: 0, descricao: 0, gravidade: 0 });
    porSubst.get(i)[campo]++;
  };
  let nNovos = 0, nDesc = 0, nGrav = 0;

  for (const [k, c] of cand) {
    const [a, b] = k.split('|').map(Number);
    const ia = Math.min(a, b), ib = Math.max(a, b);
    const ti = c.desc ? c.desc[1] : -1;
    const flip = c.desc && c.desc[2] === ib ? 1 : 0;
    if (ti >= TMPL.length) throw new Error(`modelo ${ti} não existe em INTER_TMPL`);
    if (!pos.has(k)) {
      PAIRS.push([ia, ib, c.lv, ti, flip]);
      pos.set(k, PAIRS.length - 1);
      nNovos++; conta(ia, 'novos'); conta(ib, 'novos');
      continue;
    }
    const p = PAIRS[pos.get(k)];
    if (p[3] < 0 && ti >= 0) {
      p[3] = ti; p[4] = c.desc[2] === p[1] ? 1 : 0;
      nDesc++; conta(p[0], 'descricao'); conta(p[1], 'descricao');
    }
    if (p[2] === 3 && c.lv < 3) {
      p[2] = c.lv;
      nGrav++; conta(p[0], 'gravidade'); conta(p[1], 'gravidade');
    }
  }

  console.log(`\nPares novos: ${nNovos} | pares que ganharam descrição: ${nDesc} | pares que ganharam gravidade: ${nGrav}`);
  for (const [i, n] of [...porSubst.entries()].sort((x, y) => SUBST[x[0]].localeCompare(SUBST[y[0]], 'pt'))) {
    console.log(`  ${SUBST[i]}: +${n.novos} pares, +${n.descricao} descrições, +${n.gravidade} gravidades`);
  }
  if (frasesDesconhecidas.size) {
    console.log('\nFrases da origem sem modelo em "frases" (esses pares ficam sem descrição):');
    for (const [p, n] of frasesDesconhecidas) console.log(`  ${n}× ${p}`);
  }
  console.log(`\nTotal: ${SUBST.length} substâncias com interações, ${PAIRS.length} pares.`);

  if (!nNovos && !nDesc && !nGrav) { console.log('Nada a acrescentar.'); return; }
  if (dryRun) { console.log('--dry-run: nada foi escrito.'); return; }

  html = escreverConst(html, 'INTER_SUBST', SUBST);
  html = escreverConst(html, 'INTER_PAIRS', PAIRS);
  fs.writeFileSync(HTML_FILE, html);
  console.log(`Atualizado ${HTML_FILE}`);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error('\n[ERRO] ' + e.message); process.exit(1); }
}

module.exports = { padraoDaFrase };
