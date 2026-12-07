/* Gera o estilo do PEMPal (Tailwind CSS 3) e põe-no dentro do pempal.html, entre as marcas
   «tailwind:inicio» e «tailwind:fim» (no fim do <head>).

       npm run estilo

   Correr sempre que se usar no pempal.html uma classe do Tailwind que ainda não lá estava (por exemplo
   «bg-teal-50» pela primeira vez): o navegador já não gera o estilo sozinho, como fazia o cdn.tailwindcss.com.
   Demora cerca de 2 minutos (o ficheiro tem a base do Infarmed lá dentro). */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const FICHEIRO = path.resolve(__dirname, '..', 'pempal.html');
const html = fs.readFileSync(FICHEIRO, 'utf8');
const bloco = /(<style id="estilo-tailwind">)[\s\S]*?(<\/style>)/;
if (!bloco.test(html)) throw new Error('Não encontrei o <style id="estilo-tailwind"> no pempal.html');

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'pempal-estilo-'));
const fonte = path.join(pasta, 'pempal.html');      // o pempal.html sem o estilo gerado (para não se ler a si próprio)
const entrada = path.join(pasta, 'entrada.css');
const saida = path.join(pasta, 'estilo.css');
fs.writeFileSync(fonte, html.replace(bloco, '$1$2'));
fs.writeFileSync(entrada, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
const cli = require.resolve('tailwindcss/lib/cli.js');
execFileSync(process.execPath, [cli, '-i', entrada, '--content', fonte, '-o', saida, '--minify'], { stdio: 'inherit' });
const css = fs.readFileSync(saida, 'utf8').trim();
fs.writeFileSync(FICHEIRO, html.replace(bloco, (_, a, b) => a + css + b));
fs.rmSync(pasta, { recursive: true, force: true });
console.log(`Estilo do Tailwind atualizado no pempal.html (${(css.length / 1024).toFixed(1)} KB).`);
