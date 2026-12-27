/* Põe no pempal.html os dados das ferramentas clínicas (antibioterapia, doses pediátricas, estatinas, opioides e antidepressivos).
 *
 *   node tools/embutir-ferramentas.js
 *
 * Os dados vivem em tools/ferramentas/*.json (é aí que se corrigem) e entram no pempal.html entre as marcas
 * «ferramentas:dados:inicio» e «ferramentas:dados:fim», como constantes de JavaScript. Assim o PEMPal continua
 * a ser um ficheiro único, sem ir buscar nada fora.
 */
const fs = require('fs');
const path = require('path');
const { jsonParaScript } = require('./json-para-script.js');

const PEMPAL = path.resolve(__dirname, '..', 'pempal.html');
const PASTA = path.join(__dirname, 'ferramentas');
const FICHEIROS = { FC_ATB: 'atb.json', FC_PEDIATRIA: 'pediatria.json', FC_ESTATINAS: 'estatinas.json', FC_TABELAS: 'tabelas.json',
  FC_REGUA: 'opioides.json', FC_TROCAS: 'antidepressivos.json' };

const html = fs.readFileSync(PEMPAL, 'utf8');
const nl = html.includes('\r\n') ? '\r\n' : '\n';
const INICIO = '/* ferramentas:dados:inicio (gerado por «node tools/embutir-ferramentas.js»: não editar à mão) */';
const FIM = '/* ferramentas:dados:fim */';
const a = html.indexOf(INICIO), b = html.indexOf(FIM);
if (a < 0 || b < a) { console.error('Não encontrei as marcas dos dados no pempal.html.'); process.exit(1); }

const linhas = [];
for (const [nome, ficheiro] of Object.entries(FICHEIROS)) {
  const caminho = path.join(PASTA, ficheiro);
  let dados = null;
  if (fs.existsSync(caminho)) dados = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  linhas.push(`        const ${nome} = ${jsonParaScript(dados)};`);
  console.log(`${nome}: ${dados ? Math.round(JSON.stringify(dados).length / 1024) + ' KB' : 'sem dados'}`);
}
const novo = html.slice(0, a + INICIO.length) + nl + linhas.join(nl) + nl + '        ' + html.slice(b);
if (novo === html) { console.log('Sem mudanças.'); process.exit(0); }
fs.writeFileSync(PEMPAL, novo);
console.log('pempal.html atualizado.');
