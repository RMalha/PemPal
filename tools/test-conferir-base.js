/* Ensaio do tools/conferir-base.js (corre no «npm test»). Parte sempre da base que está no pempal.html e, para a última
 * parte, imita o segundo trabalho da tarefa diária numa pasta temporária: nunca escreve no pempal.html verdadeiro. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { conferir } = require('./conferir-base.js');
const { jsonParaScript } = require('./json-para-script.js');

const RAIZ = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(RAIZ, 'pempal.html'), 'utf8');
const reg = fs.readFileSync(path.join(__dirname, 'registo-infarmed.txt'), 'utf8');
const linha = '2026-12-19 | 1064 substâncias, 8772 apresentações | preço diferente: 5 | saíram: 3 | entraram: 5\n';

let ok = 0, falhou = 0;
const t = (nome, certo) => { if (certo) { ok++; console.log('  ✓ ' + nome); } else { falhou++; console.log('  ✗ ' + nome); } };
const ler = (nome) => JSON.parse(new RegExp(`^[ \\t]*const ${nome} = (.*);$`, 'm').exec(html)[1]);
// O pempal.html com outros dados. «refazer» acerta a PRETTY e a COMBOS, como faz o update-infarmed.js.
function com(mudar, refazer = true) {
  const D = { MEDS: ler('MEDS'), PRETTY: ler('PRETTY'), COMBOS: ler('COMBOS') };
  mudar(D);
  if (refazer) {
    for (const [chave, nome, comp] of D.MEDS) for (const c of [chave, ...comp]) D.PRETTY[c] ??= nome;
    D.COMBOS = D.MEDS.filter((m) => m[2].length > 1).map(([chave, nome, comp]) => [chave, { display: nome, parts: comp }]);
  }
  return Object.entries(D).reduce((h, [nome, v]) => h.replace(new RegExp(`^([ \\t]*const ${nome} = ).*;$`, 'm'), (_, i) => i + jsonParaScript(v) + ';'), html);
}
const correr = (novo) => conferir(html, novo, reg, reg + linha);
const erro = (novo) => { try { correr(novo); return ''; } catch (e) { return e.message; } };
const recusa = (mudar, porque, refazer) => porque.test(erro(com(mudar, refazer)));

console.log('\nConferir a base nova do Infarmed');
const total = ler('MEDS').length, nApres = ler('MEDS').reduce((n, m) => n + m[3].length, 0);

// --- um dia normal
const simples = (D) => D.MEDS.filter((m) => m[2].length === 1 && m[3].length > 3);
const dia = correr(com((D) => {
  const [a, b, c] = simples(D);
  a[3].pop();
  b[3].push(['Ensaio Novo', 'Comprimido', '10 mg', '30 unidade(s)', 3.5, null, 0]);
  c[3][0][4] += 1; c[3][1][5] = 99;
  D.MEDS.push(['zz ensaio', 'Zz ensaio', ['zz ensaio'], [['Zz', 'Comprimido', '', '20 unidade(s)', null, null, null]]]);
}));
t('um dia normal passa e as contas estão certas', dia.substancias.sairam === 0 && dia.substancias.entraram === 1 && dia.substancias.depois === total + 1
  && dia.apresentacoes.antes === nApres && dia.apresentacoes.sairam === 1 && dia.apresentacoes.entraram === 2 && dia.precoDiferente === 2);
t('os preços podem mudar todos de uma vez (revisão anual)', correr(com((D) => D.MEDS.forEach((m) => m[3].forEach((a) => { a[4] = 1; })))).apresentacoes.sairam === 0);

// --- travão dos 90%
const TRAVAO = /Travão de segurança/;
t('recusa a base vazia', /MEDS está vazio/.test(erro(com((D) => { D.MEDS = []; D.PRETTY = {}; }))));
t('recusa uma base com 89% das substâncias', recusa((D) => { D.MEDS = D.MEDS.slice(0, Math.floor(total * 0.89)); }, TRAVAO));
t('recusa uma base com 89% das apresentações e as substâncias todas', recusa((D) => {
  let tirar = Math.ceil(nApres * 0.11);
  for (const m of D.MEDS) while (tirar && m[3].length > 1) { m[3].pop(); tirar--; }
}, TRAVAO));
t('aceita quando ficam 91% das substâncias e mais de 90% das apresentações', !erro(com((D) => {
  const sair = new Set([...D.MEDS].sort((a, b) => a[3].length - b[3].length).slice(0, Math.floor(total * 0.09)));
  D.MEDS = D.MEDS.filter((m) => !sair.has(m));
})));

// --- dosagens trocadas
const X = simples({ MEDS: ler('MEDS') })[0];
const [nomeX, formaX, doseX, embX] = X[3][0];
const trocar = (mudar) => com((D) => mudar(simples(D)[0][3]));
const DOSE = /^Dosagens trocadas \(1\)/;
const msg = erro(trocar((L) => { L[0][2] = '99999 mg'; }));
t('recusa uma dosagem trocada e diz o medicamento, a dosagem antiga e a nova', DOSE.test(msg) && msg.includes(`${nomeX} (${formaX}, ${embX}): «${doseX}» -> «99999 mg»`));
const ensaio = (dose) => ['Ensaio Inventado', 'Comprimido', dose, '30 unidade(s)', 2.5, 1, 0];
const com10 = trocar((L) => { L.push(ensaio('10 mg')); }), com100 = trocar((L) => { L.push(ensaio('100 mg')); });
const os2 = trocar((L) => { L.push(ensaio('10 mg'), ensaio('100 mg')); });
const passar = (a, b) => { try { conferir(a, b, reg, reg + linha); return ''; } catch (e) { return e.message; } };
t('recusa 10 mg -> 100 mg', passar(com10, com100).includes('Ensaio Inventado (Comprimido, 30 unidade(s)): «10 mg» -> «100 mg»'));
t('não pára quando só entra ou só sai uma dosagem', !passar(com10, os2) && !passar(os2, com10));
t('não pára quando a dosagem nova é de outra embalagem', !passar(com10, trocar((L) => { const e = ensaio('100 mg'); e[3] = '60 unidade(s)'; L.push(e); })));
t('depois de aceite à mão, o dia seguinte passa; uma troca nova volta a parar', !passar(com100, com100) && DOSE.test(passar(com100, com10)));
t('recusa uma base do mesmo tamanho com as dosagens todas trocadas', recusa((D) => D.MEDS.forEach((m) => m[3].forEach((a) => { a[2] += '0'; })), TRAVAO));

// --- formato
const FORMATO = /formato certo/;
const primeira = (D) => D.MEDS[0][3][0];
t('recusa MEDS que não é lista', recusa((D) => { D.MEDS = { a: 1 }; }, FORMATO, false));
t('recusa uma apresentação com um campo a menos', recusa((D) => { primeira(D).pop(); }, FORMATO));
t('recusa uma dosagem que não é texto', recusa((D) => { primeira(D)[2] = 10; }, FORMATO));
t('recusa um preço em texto ou negativo', recusa((D) => { primeira(D)[4] = '3,50'; }, FORMATO) && recusa((D) => { primeira(D)[5] = -1; }, FORMATO));
t('recusa uma substância sem apresentações', recusa((D) => { D.MEDS[0][3] = []; }, FORMATO));
t('recusa substâncias ou apresentações repetidas', recusa((D) => { D.MEDS.push(D.MEDS[0]); }, FORMATO) && recusa((D) => { D.MEDS[0][3].push([...primeira(D)]); }, FORMATO));
t('recusa a tabela dos nomes ou a das associações vazia', recusa((D) => { D.PRETTY = {}; }, FORMATO, false) && recusa((D) => { D.COMBOS = []; }, FORMATO, false));

// --- o segundo trabalho, do princípio ao fim: o repositório com a base em vigor e, ao lado, a pasta com a nova
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'pempal-conferir-'));
try {
  const repo = path.join(pasta, 'repo'), nova = path.join(pasta, 'base-nova');
  fs.mkdirSync(path.join(repo, 'tools'), { recursive: true });
  fs.mkdirSync(nova);
  fs.copyFileSync(path.join(__dirname, 'conferir-base.js'), path.join(repo, 'tools/conferir-base.js'));
  fs.writeFileSync(path.join(repo, 'pempal.html'), html);
  fs.writeFileSync(path.join(repo, 'tools/registo-infarmed.txt'), reg);
  const trabalho = (novo) => {
    fs.writeFileSync(path.join(nova, 'pempal.html'), novo);
    fs.writeFileSync(path.join(nova, 'registo-infarmed.txt'), reg + linha);
    const r = spawnSync(process.execPath, [path.join(repo, 'tools/conferir-base.js'), nova], { encoding: 'utf8' });
    return { ...r, html: fs.readFileSync(path.join(repo, 'pempal.html'), 'utf8'), reg: fs.readFileSync(path.join(repo, 'tools/registo-infarmed.txt'), 'utf8') };
  };
  const mau = trabalho(com((D) => { D.MEDS = D.MEDS.slice(0, 10); }));
  t('base recusada: dá erro, diz quantas saíram e não grava nada', mau.status === 1 && mau.stderr.includes(`Substâncias: ${total} -> 10 | saíram: ${total - 10} | entraram: 0`) && mau.html === html && mau.reg === reg);
  const dose = trabalho(trocar((L) => { L[0][2] = '99999 mg'; }));
  t('dosagem trocada: dá erro, diz qual e não grava nada', dose.status === 1 && dose.stderr.includes(`«${doseX}» -> «99999 mg»`) && dose.html === html && dose.reg === reg);
  const certa = trocar((L) => { L.pop(); L.push(ensaio('10 mg')); });
  const bom = trabalho(certa);
  t('base aceite: grava-a e mostra as contas', bom.status === 0 && bom.html === certa && bom.reg === reg + linha
    && bom.stdout.includes(`Apresentações: ${nApres} -> ${nApres} | saíram: 1 | entraram: 1 | preço diferente: 0`));
} finally { fs.rmSync(pasta, { recursive: true, force: true }); }

console.log(`\n${ok} verificações passaram, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
