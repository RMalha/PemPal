/* Confere o que o primeiro trabalho da tarefa diária entregou, antes de o segundo o gravar no repositório.
 *
 *   node tools/conferir-base.js <pasta com o pempal.html e o registo-infarmed.txt novos>
 *
 * O primeiro trabalho instala pacotes de outras pessoas. Se um viesse estragado, podia mexer no pempal.html: aqui só
 * passa um ficheiro igual ao do repositório em tudo, menos nos dados dos medicamentos (que têm de ser só dados) e
 * numa linha a mais no registo. Os dados têm de ter o formato certo e conservar pelo menos 90% das substâncias e das
 * apresentações que já lá estavam. Se passar, mostra o que mudou e copia-os para o sítio. Não usa pacotes nenhuns.
 *
 * Também pára se uma dosagem for trocada por outra (10 mg -> 100 mg). A base não guarda o n.º de registo, por isso é uma
 * aproximação: ver «trocasDeDosagem». Aqui não há maneira de a aceitar, de propósito: uma troca verdadeira aceita-se
 * atualizando a base à mão no computador (README, «Aceitar uma dosagem trocada»).
 */
const fs = require('fs');
const path = require('path');

const DADOS = /^([ \t]*)(const (?:MEDS|PRETTY|COMBOS)|let MEDS_UPDATED_AT) = (.*);$/;
const LINHA = /^\d{4}-\d\d-\d\d \| \d+ substâncias, \d+ apresentações \| preço diferente: \d+ \| saíram: \d+ \| entraram: \d+\n$/;

// O mesmo travão do update-infarmed.js, repetido porque esse corre ao lado dos pacotes. Aqui contam as que ficaram, e
// não o total: uma base do mesmo tamanho mas com tudo trocado também não passa.
const MINIMO_FACE_A_ATUAL = 0.9;

function lerDados(html) {
  const dados = {};
  for (const linha of html.split('\n')) {
    const x = DADOS.exec(linha);
    if (x) dados[x[2].split(' ')[1]] = JSON.parse(x[3]);
  }
  return dados;
}

// MEDS = [[chave, nome, [componentes], [[nome, forma, dosagem, embalagem, PVP, preço utente, preço pensionista], …]], …]
function verFormato({ MEDS, PRETTY, COMBOS }) {
  const texto = (v) => typeof v === 'string' && v.trim() !== '';
  const mal = (o) => { throw new Error(`Os dados não têm o formato certo: ${o}.`); };
  if (!Array.isArray(MEDS) || !MEDS.length) mal('MEDS está vazio ou não é uma lista');
  if (!PRETTY || typeof PRETTY !== 'object' || Array.isArray(PRETTY)) mal('PRETTY não é uma tabela de nomes');
  const chaves = new Set();
  MEDS.forEach((m, i) => {
    const onde = `substância ${i + 1}`;
    if (!Array.isArray(m) || m.length !== 4) mal(onde);
    const [chave, nome, comp, apres] = m;
    if (!texto(chave) || !texto(nome) || !Array.isArray(comp) || !comp.every(texto) || comp.join(' + ') !== chave) mal(`${onde}, nome ou componentes`);
    if (chaves.has(chave)) mal(`${onde}, repetida (${chave})`);
    chaves.add(chave);
    if (![chave, ...comp].every((c) => Object.hasOwn(PRETTY, c) && texto(PRETTY[c]))) mal(`PRETTY não tem o nome de ${chave}`);
    if (!Array.isArray(apres) || !apres.length) mal(`${chave} sem apresentações`);
    const vistas = new Set();
    for (const a of apres) {
      if (!Array.isArray(a) || a.length !== 7 || !texto(a[0]) || !a.slice(0, 4).every((v) => typeof v === 'string')) mal(`uma apresentação de ${chave}`);
      if (!a.slice(4).every((v) => v === null || (Number.isFinite(v) && v >= 0))) mal(`um preço de ${chave}`);
      const igual = a.slice(0, 4).join('|');
      if (vistas.has(igual)) mal(`uma apresentação repetida de ${chave}`);
      vistas.add(igual);
    }
  });
  const combos = MEDS.filter((m) => m[2].length > 1).map(([chave, nome, comp]) => [chave, { display: nome, parts: comp }]);
  if (JSON.stringify(COMBOS) !== JSON.stringify(combos)) mal('COMBOS não corresponde às associações de MEDS');
}

// Uma apresentação é a mesma se tiver a substância, o nome, a forma, a dosagem e a embalagem iguais (como no update-infarmed.js).
function comparar(antiga, nova) {
  const mapa = (meds) => new Map(meds.flatMap(([chave, , , apres]) => apres.map((a) => [chave + '|' + a.slice(0, 4).join('|'), JSON.stringify(a.slice(4))])));
  const contar = (a, n) => {
    const ficaram = [...a.keys()].filter((k) => n.has(k)).length;
    return { antes: a.size, depois: n.size, ficaram, sairam: a.size - ficaram, entraram: n.size - ficaram };
  };
  const A = mapa(antiga), N = mapa(nova);
  return {
    substancias: contar(new Map(antiga.map((m) => [m[0]])), new Map(nova.map((m) => [m[0]]))),
    apresentacoes: contar(A, N),
    precoDiferente: [...A].filter(([k, v]) => N.has(k) && N.get(k) !== v).length,
  };
}

// Trocas de dosagem: na mesma atualização sai uma dosagem e entra outra, com a substância, o nome, a forma e a embalagem iguais.
function trocasDeDosagem(antiga, nova) {
  const mapa = (meds) => new Map(meds.flatMap(([chave, , , apres]) => apres.map((a) => [JSON.stringify([chave, ...a.slice(0, 4)]), [chave, ...a]])));
  const A = mapa(antiga), N = mapa(nova);
  const soEm = (x, y) => [...x].filter(([k]) => !y.has(k)).map(([, a]) => a);
  const entraram = soEm(N, A);
  return soEm(A, N).flatMap((s) => entraram.filter((e) => [0, 1, 2, 4].every((i) => e[i] === s[i]))
    .map((e) => `${s[1]} (${s[2]}, ${s[4]}): «${s[3]}» -> «${e[3]}»`));
}

const resumo = ({ substancias, apresentacoes, precoDiferente }) => [['Substâncias', substancias], ['Apresentações', apresentacoes]]
  .map(([o, c]) => `${o}: ${c.antes} -> ${c.depois} | saíram: ${c.sairam} | entraram: ${c.entraram}`).join('\n') + ` | preço diferente: ${precoDiferente}`;

function conferir(antes, depois, registoAntes, registoDepois) {
  const a = antes.split('\n'), d = depois.split('\n');
  if (a.length !== d.length) throw new Error('O pempal.html novo não tem as mesmas linhas.');
  a.forEach((linha, i) => {
    if (linha === d[i]) return;
    const x = DADOS.exec(linha), y = DADOS.exec(d[i]);
    if (!x || !y || x[1] !== y[1] || x[2] !== y[2]) throw new Error(`A linha ${i + 1} do pempal.html mudou e não é de dados.`);
    if (/[<\u2028\u2029]/.test(y[3])) throw new Error(`A linha ${i + 1} traz «<» nos dados.`);
    const v = JSON.parse(y[3]);   // só dados: código dá erro
    if (/UPDATED_AT/.test(y[2]) && !Number.isInteger(v)) throw new Error('A data da base não é um número.');
  });
  if (!registoDepois.startsWith(registoAntes) || !LINHA.test(registoDepois.slice(registoAntes.length)))
    throw new Error('O registo só pode ganhar uma linha no fim.');

  const nova = lerDados(depois);
  verFormato(nova);
  const atual = lerDados(antes);
  const mudou = comparar(atual.MEDS, nova.MEDS);
  if ([mudou.substancias, mudou.apresentacoes].some((c) => c.ficaram < c.antes * MINIMO_FACE_A_ATUAL))
    throw new Error(`Travão de segurança: saíram mais de 10% das substâncias ou das apresentações, por isso nada foi gravado.\n${resumo(mudou)}\n` +
      'Veja o ficheiro do Infarmed. Se estiver certo, a base atualiza-se à mão (README, «Atualizar a base do Infarmed»).');
  const trocas = trocasDeDosagem(atual.MEDS, nova.MEDS);
  if (trocas.length)
    throw new Error(`Dosagens trocadas (${trocas.length}), por isso nada foi gravado:\n  ${trocas.join('\n  ')}\n` +
      'Confirme no Infarmed. Se estiverem certas, aceite-as no computador (README, «Aceitar uma dosagem trocada»).');
  return mudou;
}

if (require.main === module) {
  const raiz = path.resolve(__dirname, '..'), nova = path.resolve(process.argv[2]);
  const pares = [['pempal.html', path.join(raiz, 'pempal.html')], ['registo-infarmed.txt', path.join(__dirname, 'registo-infarmed.txt')]];
  const ler = (f) => fs.readFileSync(f, 'utf8');
  const [html, registo] = pares.map(([n]) => ler(path.join(nova, n)));
  const mudou = conferir(ler(pares[0][1]), html, ler(pares[1][1]), registo);
  fs.writeFileSync(pares[0][1], html);
  fs.writeFileSync(pares[1][1], registo);
  console.log(`${resumo(mudou)}\nSó mudaram os dados. Pronto a gravar.`);
}

module.exports = { conferir, trocasDeDosagem };
