/* Confere o que o primeiro trabalho da tarefa diária entregou, antes de o segundo o gravar no repositório.
 *
 *   node tools/conferir-base.js <pasta com o pempal.html e o registo-infarmed.txt novos>
 *
 * O primeiro trabalho instala pacotes de outras pessoas. Se um viesse estragado, podia mexer no pempal.html: aqui só
 * passa um ficheiro igual ao do repositório em tudo, menos nos dados dos medicamentos (que têm de ser só dados) e
 * numa linha a mais no registo. Se passar, copia-os para o sítio. Não usa pacotes nenhuns.
 */
const fs = require('fs');
const path = require('path');

const DADOS = /^([ \t]*)(const (?:MEDS|PRETTY|COMBOS)|let MEDS_UPDATED_AT) = (.*);$/;
const LINHA = /^\d{4}-\d\d-\d\d \| \d+ substâncias, \d+ apresentações \| preço diferente: \d+ \| saíram: \d+ \| entraram: \d+\n$/;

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
}

if (require.main === module) {
  const raiz = path.resolve(__dirname, '..'), nova = path.resolve(process.argv[2]);
  const pares = [['pempal.html', path.join(raiz, 'pempal.html')], ['registo-infarmed.txt', path.join(__dirname, 'registo-infarmed.txt')]];
  const ler = (f) => fs.readFileSync(f, 'utf8');
  const [html, registo] = pares.map(([n]) => ler(path.join(nova, n)));
  conferir(ler(pares[0][1]), html, ler(pares[1][1]), registo);
  fs.writeFileSync(pares[0][1], html);
  fs.writeFileSync(pares[1][1], registo);
  console.log('Só mudaram os dados. Pronto a gravar.');
}

module.exports = { conferir };
