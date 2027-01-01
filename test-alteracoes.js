/* Testes das alterações desta sessão sobre o pempal.html do repositório. */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const FICHEIRO = path.resolve(__dirname, 'pempal.html');
const html = fs.readFileSync(FICHEIRO, 'utf8');

let ok = 0, fail = 0;
const t = (nome, cond) => { if (cond) { ok++; } else { fail++; console.log('  ✗ ' + nome); } };
const secao = n => console.log('\n' + n);

/* ---------- 1. Estático (HTML/JS como texto) ---------- */
secao('0. Nada vem de fora ao abrir (segurança e redes que bloqueiam CDNs)');
{
  const head = html.slice(0, html.indexOf('</head>'));
  t('sem <script src> nem <link> de outros sites no <head>', !/<script[^>]+src="https?:|<link[^>]+href="https?:/.test(head));
  t('sem cdn.tailwindcss.com', !/cdn\.tailwindcss\.com/.test(html));
  t('sem fonts.googleapis.com', !/fonts\.googleapis\.com/.test(html));
  t('estilo do Tailwind dentro do ficheiro', /<style id="estilo-tailwind">[^<]{10000,}<\/style>/.test(html));
  t('ícones dentro do ficheiro', /font-family:'Material Icons'[^<]*data:font\/woff2;base64,/.test(html));
  t('QR code dentro do ficheiro', /var QRCode=function/.test(head));
  t('Tesseract em versão fixa, com SRI', /VENDOR_BASE\+'tesseract-5\.\d+\.\d+\/'/.test(html) && /TESSERACT_SRI='sha384-/.test(html));
  t('nada vem do jsdelivr (código, motor e dicionários na pasta vendor/)', !/cdn\.jsdelivr\.net/.test(html) && /createWorker\('por',1,\{logger,\.\.\.TESSERACT_CAMINHOS\}\)/.test(html) && /createWorker\('eng',1,\{logger,\.\.\.TESSERACT_CAMINHOS\}\)/.test(html));
  {
    // Os ficheiros da pasta vendor/ existem e as impressões digitais do pempal.html são as deles.
    const crypto = require('crypto');
    const sri = (f) => 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(path.join(__dirname, 'vendor', f))).digest('base64');
    const existe = (f) => fs.existsSync(path.join(__dirname, 'vendor', f));
    t('vendor/: Tesseract com a impressão digital certa', existe('tesseract-5.1.1/tesseract.min.js') && html.includes("TESSERACT_SRI='" + sri('tesseract-5.1.1/tesseract.min.js') + "'"));
    t('vendor/: MSAL com a impressão digital certa', existe('msal-browser-3.30.0/msal-browser.min.js') && html.includes("MSAL_SRI = '" + sri('msal-browser-3.30.0/msal-browser.min.js') + "'"));
    t('vendor/: worker, motor e dicionários do Tesseract', ['tesseract-5.1.1/worker.min.js', 'tesseract-5.1.1/core/tesseract-core-simd-lstm.wasm.js', 'tesseract-5.1.1/core/tesseract-core-lstm.wasm.js', 'tesseract-5.1.1/lang/por.traineddata.gz', 'tesseract-5.1.1/lang/eng.traineddata.gz'].every(existe));
  }
  t('MSAL com SRI', /MSAL_SRI = 'sha384-/.test(html) && /carregarScript\(MSAL_URL, MSAL_SRI\)/.test(html));
  const cab = fs.readFileSync(path.resolve(__dirname, '_headers'), 'utf8');
  t('_headers com CSP e frame-ancestors', /Content-Security-Policy:.*frame-ancestors 'none'/.test(cab));
  t('_headers: CSP sem o jsdelivr e vendor/ legível pela cópia guardada', !/jsdelivr/.test(cab.match(/Content-Security-Policy:.*/)[0]) && /\/vendor\/\*\s+Access-Control-Allow-Origin: \*/.test(cab));
  t('.assetsignore publica a pasta vendor/ e a privacidade', /!vendor\/\*\*/.test(fs.readFileSync(path.join(__dirname, '.assetsignore'), 'utf8')) && /!privacidade\.html/.test(fs.readFileSync(path.join(__dirname, '.assetsignore'), 'utf8')));
  t('_headers publicado (.assetsignore)', /^!_headers$/m.test(fs.readFileSync(path.resolve(__dirname, '.assetsignore'), 'utf8')));
}

secao('1. Aviso de cookies removido');
t('sem div cookieConsent', !/cookieConsent/.test(html));
t('sem botão Entendido', !/>Entendido</.test(html));
t('sem initCookieConsent', !/initCookieConsent/.test(html));
t('sem handleCookieChoice', !/handleCookieChoice/.test(html));

secao('2. Importação da PEM removida');
t('sem botão IMPORTAR DA PEM', !/IMPORTAR DA PEM/.test(html));
t('sem modal pemModal', !/id="pemModal"/.test(html));
t('sem openPemImportModal', !/openPemImportModal/.test(html));
t('sem PEM_PREFIX', !/PEM_PREFIX/.test(html));
t('sem pemDecode/pemAnalyse/pemConfirm', !/pemDecode|pemAnalyse|pemConfirm/.test(html));
t('sem FAQ sobre a PEM', !/Importar da PEM/.test(html));
t('subtítulo do FAQ já não fala da PEM', !/importação da PEM/.test(html));

secao('3. Menu');
{
  const iGuia = html.indexOf('>Guia Terapêutica<');
  const iLista = html.indexOf('>Lista de Guias<');
  t('Guia Terapêutica antes de Lista de Guias', iGuia > 0 && iLista > iGuia);
}

secao('4. Notas com limite 260');
t('sem maxlength 255 remanescente', !/maxlength="255"/.test(html));
t('formMedNotes com 260', /id="formMedNotes"[^>]*maxlength="260"/.test(html));
t('notesArea com 260', /id="notesArea"[^>]*maxlength="260"/.test(html));
t('contador do formMedNotes', /data-nota-contador="formMedNotes"/.test(html));
t('contador das notas gerais', /data-nota-contador="notesArea"/.test(html));
t('contador na revisão de listas', /data-nota-contador="lpNotes_/.test(html));
t('função atualizarContadorNota', /function atualizarContadorNota/.test(html));

secao('5. Contacto (mantido como estava: link mailto, sem formul\u00e1rio)');
t('link mailto presente', /href="mailto:pempal@proton\.me"/.test(html));
t('sem campos de formul\u00e1rio', !/id="ct(Name|Email|Subject|Message)"/.test(html));
t('sem sendContactForm', !/sendContactForm/.test(html));
t('sem CONTACT_EMAIL', !/CONTACT_EMAIL/.test(html));
t('texto original preservado', /n\u00e3o tem servidor nem formul\u00e1rios/.test(html));

secao('6. Sobre com secções recolhíveis');
t('função toggleAboutSection', /function toggleAboutSection/.test(html));
{
  const i = html.indexOf('id="aboutView"');
  const j = html.indexOf('id="faqView"');
  const sobre = html.slice(i, j);
  t('3 secções recolhíveis', (sobre.match(/toggleAboutSection\(this\)/g) || []).length === 3);
  t('Autoria fora do acordeão', /Autoria<\/h3>/.test(sobre) && !/toggleAboutSection[^]*?Autoria<\/h3>/.test(sobre.split('Autoria</h3>')[0] + 'Autoria</h3>'));
  t('secções recolhidas por omissão', (sobre.match(/<div class="hidden px-4 py-3/g) || []).length === 3);
}

secao('7. Equivalências e STOPP/START');
t('sem quadro "Sem equivalências aplicáveis"', !/Sem equivalências aplicáveis/.test(html));
t('sem item "Critérios STOPP/START não aplicados"', !/Critérios STOPP\/START não aplicados/.test(html));
t('separador stopp condicionado a isElderly', /k==='stopp'\s*\n?\s*\?\s*\(opts\.stopp && isElderly\)/.test(html));

secao('8. Dados clínicos agrupados');
t('DX_SUBS definido', /const DX_SUBS = \{\}/.test(html));
t('DX_PARENT definido', /const DX_PARENT = \{\}/.test(html));
t('modal dxSubModal', /id="dxSubModal"/.test(html));
t('função openDxSubModal', /function openDxSubModal/.test(html));
t('função onDxParentToggle', /function onDxParentToggle/.test(html));

/* ---------- 2. Funcional (execução do script em jsdom) ---------- */
secao('9. Execução em jsdom');
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/' });
const win = dom.window, doc = win.document;
t('script executou sem erro', typeof win.doseOptionsFor === 'function');
// `const` de topo num script clássico não fica em window: acede-se pelo eval do próprio dom.
const G = nome => win.eval(nome);
const SET = (nome, valorJs) => win.eval(nome + ' = ' + valorJs);

/* A apresentação que um ensaio põe na guia. O Infarmed muda a ordem das apresentações de um dia para o outro: nunca se
   usa «a primeira», pede-se o que o ensaio quer. Se não existir, o ensaio pára e diz qual falta, em vez de usar outra.
     dose:  o texto da dosagem, uma função que a reconhece ou, sem nada, qualquer uma;
     forma: 'oral' (comprimido ou cápsula de engolir), 'qualquer' ou uma expressão, por exemplo /creme/i;
     mais:  outra condição sobre a apresentação [nome, forma, dosagem, embalagem, PVP, preço utente, preço pensionista].
   Entre as que servem: primeiro a libertação normal, depois as que têm preço, depois por ordem alfabética. */
const ENGOLIR = (f) => /comprimido|cápsula/i.test(f) && !/vaginal|sublingual|bucal|chupar|inalação/i.test(f);
const apresentacoes = (key, dose, forma = 'oral', mais = () => true) => {
  const e = G('MEDS_BY_KEY').get(key);
  const serve = (a) => (!dose || (typeof dose === 'function' ? dose(a[2]) : a[2] === dose))
    && (forma === 'qualquer' || (forma === 'oral' ? ENGOLIR(a[1]) : forma.test(a[1]))) && mais(a);
  const ordem = (a) => (/prolongada|modificada|gastrorresist/i.test(a[1]) ? 1 : 0) + (a[5] > 0 ? '0' : '1') + JSON.stringify(a);
  return e ? e.apres.filter(serve).sort((a, b) => (ordem(a) < ordem(b) ? -1 : 1)) : [];
};
const escolher = (key, dose, forma = 'oral', mais) => {
  const a = apresentacoes(key, dose, forma, mais)[0];
  if (a) return a;
  const e = G('MEDS_BY_KEY').get(key), ha = e ? [...new Set(e.apres.map((x) => `${x[2]} (${x[1]})`))] : [];
  throw new Error(`Este ensaio precisa de ${key}${dose ? ', ' + (typeof dose === 'function' ? 'com a dose que ele pede' : dose) : ''}, forma ${forma === 'oral' ? 'comprimido ou cápsula' : forma}${mais ? ', com a condição ' + mais : ''}, e a base não tem. `
    + (e ? `Tem: ${ha.slice(0, 12).join('; ')}${ha.length > 12 ? '…' : ''}.` : 'A substância não está na base.'));
};

secao('10. Doses: todas as apresentações do DCI');
{
  const e = G('MEDS_BY_KEY').get('sertralina');
  const doses = win.doseOptionsFor(e, null).map(x => x.dose);
  t('sertralina inclui 50 mg', doses.includes('50 mg'));
  t('sertralina inclui 100 mg', doses.includes('100 mg'));
  t('sertralina inclui 150 mg (só Semonic)', doses.includes('150 mg'));
  t('sertralina inclui 20 mg/ml (só Zoloft)', doses.includes('20 mg/ml'));
  t('doses ordenadas por valor', doses.indexOf('50 mg') < doses.indexOf('100 mg'));
  t('sem doses duplicadas', new Set(doses).size === doses.length);

  // 50 mg tem genérico: a apresentação escolhida deve ser genérica, não Zoloft
  const opt50 = win.doseOptionsFor(e, null).find(x => x.dose === '50 mg');
  t('50 mg escolhe apresentação genérica', win.isGenericBrand(e.dci, e.apres[opt50.i][0]));

  // filtro por marca continua restrito
  const zoloft = win.doseOptionsFor(e, 'zoloft').map(x => x.dose);
  t('filtro por marca continua restrito', zoloft.includes('20 mg/ml') && !zoloft.includes('150 mg'));
}
{
  // controlo noutra substância: nenhuma dose desaparece face à lista completa
  let verificadas = 0, falhas = 0;
  for (const [key] of G('MEDS').slice(0, 400)) {
    const e = G('MEDS_BY_KEY').get(key);
    const todas = new Set(e.apres.map(a => a[2]));
    const oferecidas = new Set(win.doseOptionsFor(e, null).map(x => x.dose));
    verificadas++;
    if (todas.size !== oferecidas.size) falhas++;
  }
  t(`400 substâncias oferecem todas as doses (falhas: ${falhas})`, falhas === 0 && verificadas === 400);
}
{
  // empate no genérico e no preço: pela boca primeiro, e nunca a ordem da lista do Infarmed
  const ap = (nome, forma, preco = null) => [nome, forma, '50 mg', '10 unidade(s)', preco, preco, preco];
  const ordens = (l) => [l, [...l].reverse(), ...l.map((_, i) => [...l.slice(i), ...l.slice(0, i)])];
  const escolhida = (l, marca = null) => { const e = { dci: 'Inventado', apres: l }; return e.apres[win.doseOptionsFor(e, marca)[0].i]; };
  const sempre = (l, forma, marca) => ordens(l).every((x) => escolhida(x, marca)[1] === forma);
  t('empate: o comprimido ganha ao supositório e ao sublingual, em qualquer ordem', sempre([ap('Alfa', 'Supositório'), ap('Beta', 'Comprimido sublingual'), ap('Zeta', 'Comprimido')], 'Comprimido'));
  t('empate com preço igual: também', sempre([ap('Alfa', 'Supositório', 2), ap('Zeta', 'Comprimido', 2)], 'Comprimido'));
  t('empate dentro da mesma marca: também', sempre([ap('Alfa', 'Supositório'), ap('Alfa Forte', 'Comprimido')], 'Comprimido', 'alfa'));
  t('empate sem nada pela boca: gotas nasais antes do colírio, creme antes do creme vaginal', sempre([ap('Alfa', 'Colírio, solução'), ap('Zeta', 'Gotas nasais, solução')], 'Gotas nasais, solução') && sempre([ap('Alfa', 'Creme vaginal'), ap('Zeta', 'Creme')], 'Creme'));
  t('a forma de engolir ganha ao supositório mais barato', sempre([ap('Zeta', 'Comprimido', 3), ap('Alfa', 'Supositório', 2)], 'Comprimido'));
  t('a forma de engolir ganha ao supositório genérico e ao sublingual genérico', sempre([ap('Zeta', 'Comprimido', 1), ap('Inventado Generis', 'Supositório', 2)], 'Comprimido') && sempre([ap('Zeta', 'Liofilizado oral', 1), ap('Inventado Generis', 'Comprimido sublingual', 0)], 'Liofilizado oral'));
  t('a forma de engolir ganha à injetável genérica sem preço', sempre([ap('Zeta', 'Solução oral', 6), ap('Inventado Basi', 'Solução injetável')], 'Solução oral'));
  t('entre as outras vias continua a ganhar a genérica e depois a mais barata', sempre([ap('Zeta', 'Suspensão para pulverização nasal'), ap('Alfa', 'Solução pressurizada para inalação', 5)], 'Solução pressurizada para inalação')
    && sempre([ap('Zeta', 'Solução cutânea', 6.28), ap('Alfa', 'Colírio, solução', 6)], 'Colírio, solução') && sempre([ap('Zeta', 'Colírio, solução', 10.97), ap('Alfa', 'Gotas auriculares, solução', 9.96)], 'Gotas auriculares, solução')
    && sempre([ap('Zeta', 'Suspensão para pulverização nasal', 35), ap('Alfa', 'Suspensão injetável em seringa pré-cheia', 8)], 'Suspensão injetável em seringa pré-cheia') && sempre([ap('Zeta', 'Creme', 1), ap('Inventado Generis', 'Supositório', 2)], 'Supositório'));
  t('entre as de engolir continua a ganhar a genérica e depois a mais barata', (() => { const l = [ap('Zeta', 'Comprimido', 1), ap('Inventado Generis', 'Cápsula', 3), ap('Inventado Alter', 'Comprimido', 2), ap('Alfa', 'Supositório', 0.5)]; return ordens(l).every((x) => escolhida(x)[0] === 'Inventado Alter'); })());
  const mudam = [];
  for (const [key, e] of G('MEDS_BY_KEY')) {
    const ver = (apres, marca) => JSON.stringify(win.doseOptionsFor({ ...e, apres }, marca).map((x) => [x.dose, apres[x.i]]));
    for (const marca of [null, ...win.brandGroupsFor(e).brands.map((b) => win.normalizePt(b.name))])
      if (ver(e.apres, marca) !== ver([...e.apres].reverse(), marca)) mudam.push(key + (marca ? ' [' + marca + ']' : ''));
  }
  t(`a apresentação proposta não depende da ordem da base (mudam: ${mudam.length} ${mudam.slice(0, 3).join(', ')})`, !mudam.length);

  // na mesma via, o alfabeto nunca escolhe entre formas diferentes nem entre marcas de insulina: vale a lista EMPATES
  const deReal = (key, dose, ...l) => { const apres = l.map(([nome, forma]) => [nome, forma, dose, '5 unidade(s)', null, null, null]); return ordens(apres).map((x) => { const r = { key, dci: key, apres: x }; return x[win.doseOptionsFor(r, null)[0].i][0] + ', ' + x[win.doseOptionsFor(r, null)[0].i][1]; }).filter((x, i, a) => a.indexOf(x) === i).join(' ou '); };
  const CASOS = [['insulina aspartico (soluvel)', '100 U/ml', ['NovoRapid Penfill', 'Solução injetável em cartucho'], ['Fiasp', 'Solução injetável em cartucho']], ['insulina glargina', '100 U/ml', ['Lantus', 'Solução injetável'], ['Abasaglar', 'Solução injetável em caneta pré-cheia']],
    ['insulina humana (soluvel)', '100 U.I./ml', ['Humulin Regular', 'Solução injetável'], ['Actrapid Penfill', 'Solução injetável em cartucho']], ['galantamina', '8 mg', ['Galantamina Generis', 'Cápsula de libertação prolongada'], ['Galantamina Generis', 'Comprimido revestido por película']],
    ['cetoconazol', '20 mg/g', ['Tedol', 'Creme'], ['Nizoral', 'Champô']], ['nicotina', '2 mg', ['Nicorette', 'Goma para mascar medicamentosa'], ['Niquitin Citrus', 'Comprimido para chupar']], ['nicotina', '4 mg', ['Nicorette', 'Goma para mascar medicamentosa'], ['Niquitin Menta', 'Comprimido para chupar']]];
  for (const [key, dose, certa, outra] of CASOS) { const tem = deReal(key, dose, outra, certa); t(`empate: ${key} ${dose} fica com ${certa.join(', ')} ` + (tem === certa.join(', ') ? '' : tem), tem === certa.join(', ')); }
  { // sem marca, nunca a ultrarrápida (Lyumjev); quem escolhe Lyumjev fica com ela
    const l = [['Lyumjev', 'Solução injetável'], ['Lyumjev', 'Solução injetável em cartucho'], ['Lyumjev KwikPen', 'Solução injetável em caneta pré-cheia'], ['Humalog', 'Solução injetável'], ['Humalog', 'Solução injetável em cartucho'], ['Humalog KwikPen', 'Solução injetável em caneta pré-cheia']].map(([n, f]) => [n, f, '100 U/ml', '5 unidade(s)', null, null, null]);
    const da = (marca) => [...new Set(ordens(l).map((x) => { const a = x[win.doseOptionsFor({ key: 'insulina lispro (soluvel)', dci: 'Insulina lispro (solúvel)', apres: x }, marca)[0].i]; return a[0] + ', ' + a[1]; }))].join(' ou ');
    t('insulina lispro sem marca: Humalog, e não Lyumjev ' + da(null), da(null) === 'Humalog, Solução injetável em cartucho');
    t('insulina lispro com a marca escolhida: fica essa marca ' + da('lyumjev'), da('lyumjev') === 'Lyumjev, Solução injetável em cartucho' && da('humalog') === 'Humalog, Solução injetável em cartucho');
  }
  t('cetirizina: o comprimido de engolir ganha ao de chupar', sempre([ap('Alfa', 'Comprimido para chupar'), ap('Zeta', 'Comprimido revestido por película')], 'Comprimido revestido por película'));

  // um empate novo entre formas (ou entre marcas de injetáveis) tem de entrar na lista. À noite só avisa: não pára os preços
  const aNoite = !!process.env.GITHUB_ACTIONS, novos = [], E = G('EMPATES'), INJ = win.eval("via('Solução injetável')");
  for (const [key, e] of G('MEDS_BY_KEY')) {
    const g = win.brandGroupsFor(e);
    for (const [marca, l, gen] of [['', e.apres.map((_, i) => i), new Set(g.generic)], ...g.brands.map((b) => [' [' + b.name + ']', b.indices, new Set()])])
      for (const dose of new Set(l.map((i) => e.apres[i][2]))) {
        const a = win.empatadas(e, l.filter((i) => e.apres[i][2] === dose), gen).map((i) => e.apres[i]);
        const decide = new Set(a.map((x) => x[1])).size > 1 || (win.eval('via')(a[0][1]) === INJ && new Set(a.map((x) => x[0])).size > 1);
        if (decide && !a.some((x) => (E[key + ' | ' + dose] || []).includes(x[0] + ' | ' + x[1]))) novos.push(key + marca + ' ' + dose);
      }
  }
  t('os empates entre formas ou marcas de injetáveis estão todos na lista EMPATES: ' + novos.slice(0, 5).join('; '), !novos.length || aNoite);
  if (aNoite && novos.length) console.log('::warning::PEMPal: empates novos por escolher (lista EMPATES): ' + novos.join('; '));
}

// Os ensaios 10b e 10c trocam as apresentações de algumas substâncias. À noite, uma que tenha saído da base salta-se
// com um aviso: não pára a atualização dos preços. De dia falha, para se escolher outra.
const foraDaBase = (chaves) => {
  const falta = chaves.filter((k) => !G('MEDS_BY_KEY').has(k)), aNoite = !!process.env.GITHUB_ACTIONS;
  t('as substâncias destes ensaios estão na base: ' + falta.join(', '), !falta.length || aNoite);
  if (aNoite && falta.length) console.log('::warning::PEMPal: ensaios saltados, a substância já não está na base: ' + falta.join(', '));
  return falta;
};
secao('10b. Morfina e messalazina: a mesma dose em duas formas');
if (!foraDaBase(['morfina', 'messalazina']).length) {
  // apresentações escritas aqui, postas no lugar das da base e repostas no fim: não depende do que está à venda hoje
  const M = G('MEDS_BY_KEY'), $ = (id) => doc.getElementById(id), alerta = win.alert; win.alert = () => {};
  const X = { morfina: [['Dropizale', 'Gotas orais, solução', '10 mg/ml', '1 unidade(s) - 10 ml', 55.72, 55.72, 55.72], ['Morfina Basi', 'Solução injetável', '10 mg/ml', '10 unidade(s) - 1 ml', null, null, null], ['Morfina Basi', 'Solução injetável', '20 mg/ml', '10 unidade(s) - 10 ml', null, null, null],
      ['Oramorph', 'Solução oral', '20 mg/ml', '1 unidade(s) - 20 ml', 9.97, 6.28, 6.28], ['MST', 'Comprimido de libertação prolongada', '10 mg', '30 unidade(s)', 6.68, 4.21, 4.21]],
    messalazina: [['Azzavix', 'Supositório', '500 mg', '12 unidade(s)', 6.61, 2.05, 2.05], ['Pentasa', 'Comprimido de libertação prolongada', '500 mg', '20 unidade(s)', 9.9, 3.07, 3.07], ['Pentasa', 'Supositório', '1000 mg', '10 unidade(s)', 16.2, 5.02, 5.02],
      ['Azzavix', 'Comprimido gastrorresistente', '1000 mg', '60 unidade(s)', 32.66, 10.12, 10.12], ['Pentasa', 'Suspensão retal', '1000 mg/100 ml', '7 unidade(s) - 100 ml', 22.58, 7, 7], ['Asacol', 'Comprimido gastrorresistente', '800 mg', '60 unidade(s)', 33.14, 10.27, 10.27]] };
  const eram = Object.fromEntries(Object.keys(X).map((k) => [k, M.get(k).apres])), por = (f) => Object.keys(X).forEach((k) => { M.get(k).apres = f(X[k]); });
  const texto = (o) => o.textContent || o.innerText || '', opcoes = (id) => [...$(id).options].filter((o) => o.value !== '');
  const linhas = (key) => { win.populateDoseOptions(M.get(key), null); return opcoes('formDose').map(texto).sort().join('; '); };
  const forma = (key, id) => { const o = $(id).selectedOptions[0]; return o && o.value !== '' ? M.get(key).apres[+o.value][1] : ''; };
  const guia = (key, a) => { SET('medications', '[]'); G('medications').push({ id: 1, key, dci: M.get(key).dci, comp: M.get(key).comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', freq: '', notes: '' }); };
  for (const [qual, f] of [['', (l) => l], [' (outra ordem)', (l) => [...l].reverse()]]) {
    por(f);
    t('formulário: a morfina tem uma linha para cada forma' + qual + ' ' + linhas('morfina'), linhas('morfina') === ['10 mg', '10 mg/ml (gotas orais)', '10 mg/ml (injetável)', '20 mg/ml (injetável)', '20 mg/ml (solução oral)'].sort().join('; '));
    t('formulário: a messalazina também, só onde há as duas' + qual + ' ' + linhas('messalazina'), linhas('messalazina') === ['500 mg (oral)', '500 mg (supositório)', '800 mg', '1000 mg (oral)', '1000 mg (supositório)', '1000 mg/100 ml'].sort().join('; '));
    // cada apresentação, já na guia: ao editar aparece a forma dela e, ao guardar sem mexer, nada muda
    for (const key of Object.keys(X)) for (const a of X[key]) {
      guia(key, a); const antes = JSON.stringify(G('medications')); win.editMed(1); const f1 = forma(key, 'formDose'); win.saveNewMedication();
      t(`editar ${a[0]}, ${a[2]} (${a[1]}): aparece a forma dela e nada muda ao guardar${qual}`, f1 === a[1] && JSON.stringify(G('medications')) === antes);
    }
    // escolhendo a outra linha, muda a forma, e a dose gravada continua a ser só a dose
    guia('morfina', X.morfina[1]); win.editMed(1); { const o = opcoes('formDose').find((x) => /gotas orais/.test(texto(x))); if (o) { $('formDose').value = o.value; win.saveNewMedication(); } else win.hideAddForm(); }
    t('escolher a outra linha muda a forma, e a dose da guia fica «10 mg/ml»' + qual, G('medications')[0].forma === 'Gotas orais, solução' && G('medications')[0].doseTxt === '10 mg/ml');
    // guia antiga com um produto que já não está à venda, ou sem a forma: fica na via que tem
    guia('morfina', ['Morfina Antiga', 'Solução injetável', '10 mg/ml', '', null, null]); win.editMed(1); t('guia antiga: a morfina injetável que já não está à venda abre na injetável' + qual, forma('morfina', 'formDose') === 'Solução injetável'); win.hideAddForm();
    guia('morfina', ['Morfina Basi', undefined, '20 mg/ml', '', null, null]); win.editMed(1); t('guia antiga sem a forma: vale o nome do produto' + qual, forma('morfina', 'formDose') === 'Solução injetável'); win.hideAddForm();
    // «Adicionar lista»
    const le = (x) => { const p = win.buildPendingItem(x); return p.key + ' | ' + (p.apresIdx == null ? '-' : p.entry.apres[p.apresIdx][1] + ' ' + p.entry.apres[p.apresIdx][2]) + (p.suggested ? ' ?' : ''); };
    for (const [x, certo] of [['Morfina 10 mg/ml em SOS', 'morfina | Gotas orais, solução 10 mg/ml ?'], ['Morfina 10 mg/ml injetável em SOS', 'morfina | Solução injetável 10 mg/ml'], ['Morfina, 20 mg/ml, Solução injetável, 1 em SOS', 'morfina | Solução injetável 20 mg/ml'],
      ['Morfina 20 mg/ml solução oral 1 ao jantar', 'morfina | Solução oral 20 mg/ml'], ['Morfina 10 mg/ml ampolas SC em SOS', 'morfina | Solução injetável 10 mg/ml'], ['Morfina Basi 10 mg/ml em SOS', 'morfina | Solução injetável 10 mg/ml'], ['Morfina 10 mg ao jantar', 'morfina | Comprimido de libertação prolongada 10 mg'],
      ['Morfina 10 mg injetável em SOS', 'morfina | - ?'], ['Messalazina 500 mg 1+1+1', 'messalazina | Comprimido de libertação prolongada 500 mg ?'], ['Messalazina 500 mg comprimidos 1+1+1', 'messalazina | Comprimido de libertação prolongada 500 mg'], ['Messalazina 1000 mg supositório ao deitar', 'messalazina | Supositório 1000 mg'],
      ['Messalazina 1 g sup ao deitar', 'messalazina | Supositório 1000 mg ?'], ['Pentasa 1000 mg supositórios ao deitar', 'messalazina | Supositório 1000 mg'], ['Messalazina 1000 mg enema ao deitar', 'messalazina | - ?'], ['Messalazina 1000 mg/100 ml enema ao deitar', 'messalazina | Suspensão retal 1000 mg/100 ml'], ['Messalazina 800 mg 1+0+1', 'messalazina | Comprimido gastrorresistente 800 mg']])
      t(`lista: «${x}» → ${certo}${qual} ` + (le(x) === certo ? '' : `(deu: ${le(x)})`), le(x) === certo);
    // fotografia: o que a caixa diz conta; se não disser, fica a de engolir (e vem sempre «sugerido»)
    const foto = (x) => win.scanTextForMeds(x).filter((p) => X[p.key]).map((p) => (p.apresIdx == null ? '-' : p.entry.apres[p.apresIdx][1]) + (p.suggested ? ' ?' : '')).join('; ');
    for (const [x, certo] of [['Messalazina\n1000 mg\nSupositórios', 'Supositório ?'], ['Messalazina 1000 mg', 'Comprimido gastrorresistente ?'], ['Morfina\n10 mg/ml\nSolução injetável', 'Solução injetável ?'], ['Morfina 20 mg/ml Solução oral', 'Solução oral ?']])
      t(`fotografia: «${x.replace(/\n/g, ' / ')}» → ${certo}${qual} ` + (foto(x) === certo ? '' : `(deu: ${foto(x)})`), foto(x) === certo);
    // no cartão da revisão: as duas linhas, com a que foi lida escolhida, e a que o médico escolher é a que entra
    SET('listPending', "[buildPendingItem('Messalazina 1000 mg supositório ao deitar'), buildPendingItem('Morfina 10 mg/ml ao deitar')]"); win.renderListReview();
    t('revisão da lista: a forma lida vem escolhida' + qual, forma('messalazina', 'lpDose_0') === 'Supositório' && /1000 mg \(oral\)/.test($('lpDose_0').textContent) && /1000 mg \(supositório\)/.test($('lpDose_0').selectedOptions[0].textContent) && /sugerido/.test($('lpCard_1').textContent) && forma('morfina', 'lpDose_1') === 'Gotas orais, solução');
    const inj = opcoes('lpDose_1').find((o) => /injetável/.test(o.textContent)); SET('medications', '[]'); if (inj) win.listSetDose(1, inj.value); win.confirmListAdd();
    t('revisão da lista: entra na guia a forma escolhida, com a dose de sempre' + qual, !!inj && G('medications').map((m) => m.forma + ' ' + m.doseTxt).join('; ') === 'Supositório 1000 mg; Solução injetável 10 mg/ml');
  }
  // uma guia antiga, com a morfina injetável já gravada: abrir, analisar e copiar não a mudam
  por((l) => l); guia('morfina', X.morfina[1]); const gravada = { id: 'g1', code: 'ABC234', nome: 'dor', savedAt: 1, notes: '', meds: JSON.parse(JSON.stringify(G('medications'))) };
  const igual = () => { const m = G('medications')[0]; return ['key', 'nome', 'forma', 'doseTxt', 'put', 'peqAlmoco'].every((c) => m[c] === gravada.meds[0][c]); };
  SET('medications', '[]'); win.loadGuideIntoTable(gravada); const abriu = igual(); const o = { dup: true, dose: true, inter: true, price: true, combo: true, stopp: true }; win.eval('pendingAnalysisOptions = ' + JSON.stringify(o)); win.runAnalysis(false, o); win.renderTable();
  t('guia antiga: a morfina injetável não muda sozinha', abriu && igual() && /"forma":"Solução injetável","dose":"10 mg\/ml"/.test(win.listaParaAPem()));
  t('na guia e no papel, a morfina injetável diz a forma', /10 mg\/ml \(injetável\)/.test($('medsTableBody').textContent) && /10 mg\/ml \(injetável\)/.test($('printTable').textContent));
  // só nestas duas substâncias
  { const e = { key: 'inventado', dci: 'Inventado', apres: X.morfina }; win.populateDoseOptions(e, null); t('nas outras substâncias há uma linha por dose, sem a forma', opcoes('formDose').length === 3 && !opcoes('formDose').some((x) => /\(/.test(texto(x)))); }
  Object.keys(X).forEach((k) => { M.get(k).apres = eram[k]; }); SET('medications', '[]'); SET('listPending', '[]'); SET('guideCode', 'null'); SET('currentGuideListId', 'null'); win.renderTable(); win.showView('guideContentView'); win.alert = alerta;
}

secao('10b2. Guia: a forma do que não é de engolir, e os blocos do telemóvel');
{
  const linha = (forma, mais = {}) => ({ id: 1, key: 'x', dci: 'Inventado', comp: ['x'], nome: 'Marca', forma, doseTxt: '10 mg', jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '2', deitar: '', sos: '', notes: '', ...mais });
  const ver = (forma, mais) => { SET('medications', JSON.stringify([linha(forma, mais)])); win.renderTable();
    return [doc.querySelector('#medsTableBody td div').textContent, doc.querySelector('#printTable tbody td div').textContent]; };
  for (const [forma, diz] of [['Solução injetável em caneta pré-cheia', 'injetável'], ['Supositório', 'supositório'], ['Adesivo transdérmico', 'adesivo transdérmico'], ['Colírio, solução', 'colírio'], ['Creme vaginal', 'creme vaginal'],
    ['Pó para inalação, cápsula', 'pó para inalação'], ['Comprimido sublingual', 'comprimido sublingual'], ['Solução para perfusão', 'solução para perfusão'], ['Implante', 'implante']]) {
    const v = ver(forma); t(`«${forma}»: diz «(${diz})» na guia e no papel (${v.join(' / ')})`, v[0] === `Marca (Inventado) 10 mg (${diz})` && v[1] === `Inventado 10 mg (${diz})`); }
  for (const forma of ['Comprimido revestido por película', 'Cápsula', 'Solução oral', 'Gotas orais, solução', 'Xarope', 'Comprimido orodispersível', 'Liofilizado oral', '', null]) {
    const v = ver(forma); t(`«${forma}»: fica só o nome e a dose (${v.join(' / ')})`, v[0] === 'Marca (Inventado) 10 mg' && v[1] === 'Inventado 10 mg'); }
  t('a frequência continua a seguir à dose', ver('Solução injetável', { freq: 'semanal' })[0] === 'Marca (Inventado) 10 mg (injetável) · 1x por semana');
  ver('<img src=x onerror="window.__mau=1"> transdérmico'); t('a forma de uma guia importada aparece como texto', !doc.querySelector('#medsTableBody img, #printTable tbody img') && !win.__mau);
  // todas as formas da base que não são de engolir têm um nome para mostrar
  const formaAVista = win.eval('formaAVista'), via = win.eval('via');
  const mas = [...new Set(MEDS_FORMAS())].filter((f) => (via(f) !== -1) !== / \(.+\)$/.test(formaAVista(f)) || /\(oral\)/.test(formaAVista(f)));
  function MEDS_FORMAS() { return G('MEDS').flatMap((m) => m[3].map((a) => a[1])); }
  t('todas as formas da base: só as que não são de engolir se mostram (erradas: ' + mas.join(', ') + ')', !mas.length);
  // a base diz «por nebulização» em cinco que não são para nebulizador; os que são mesmo ficam como estão
  const NEB = 'Solução para inalação por nebulização';
  for (const [nome, diz] of [['Vibrocil', 'pulverização nasal'], ['Vibrocil Actilong', 'pulverização nasal'], ['Vibrocil Actilong Mentol', 'pulverização nasal'], ['Rinerge', 'pulverização nasal'], ['Spiriva Respimat', 'solução para inalação'],
    ['Ventilan', 'solução para inalação por nebulização'], ['Atrovent Unidose', 'solução para inalação por nebulização'], ['Combivent Unidose', 'solução para inalação por nebulização']]) {
    const v = ver(NEB, { nome }); t(`${nome}: diz «(${diz})» na guia e no papel (${v.join(' / ')})`, v[0] === `${nome} (Inventado) 10 mg (${diz})` && v[1] === `Inventado 10 mg (${diz})`); }
  t('Vibrocil em gotas continua a dizer «(gotas nasais)»', ver('Gotas nasais, solução', { nome: 'Vibrocil' })[1] === 'Inventado 10 mg (gotas nasais)');
  t('Spiriva Respimat diz o mesmo que o Spiolto e o Striverdi', formaAVista(NEB, 'Spiriva Respimat') === formaAVista('Solução para inalação', 'Striverdi Respimat'));
  // no cartão de «Adicionar lista», a dose escolhida diz a forma
  SET('listPending', "[buildPendingItem('Insulina glargina 100 U/ml ao deitar'), buildPendingItem('Losartan 50 mg ao pequeno-almoço')]"); win.renderListReview();
  const dose = (i) => doc.getElementById('lpDose_' + i).selectedOptions[0].textContent;
  t('cartão de «Adicionar lista»: a insulina diz «(injetável)» e o losartan só a dose ' + dose(0) + ' / ' + dose(1), dose(0) === '100 U/ml (injetável)' && dose(1) === '50 mg');
  { const e = G('MEDS_BY_KEY').get('brometo de tiotropio'), eram = e.apres; e.apres = [['Spiriva Respimat', NEB, '2.5 µg/dose', '1 unidade(s) - 60 dose(s)', 1, 1, 1]];
    SET('listPending', "[buildPendingItem('Spiriva Respimat 2.5 µg/dose ao pequeno-almoço')]"); win.renderListReview(); const op = [...doc.getElementById('lpDose_0').options].map((o) => o.textContent); e.apres = eram;
    t('cartão de «Adicionar lista»: o Spiriva Respimat também (' + op.join(' / ') + ')', op.includes('2.5 µg/dose (solução para inalação)')); }
  SET('listPending', '[]');

  // telemóvel: cada valor leva o nome da coluna, igual ao do cabeçalho da tabela
  ver('Comprimido');
  const cab = [...doc.querySelectorAll('.fc-guia thead th')].map((x) => x.textContent.trim()), cel = [...doc.querySelectorAll('#medsTableBody tr td')];
  t('guia: cada hora leva o nome da sua coluna', cab.length === 10 && cel.length === 10 && cel.slice(1, 8).every((c, i) => c.dataset.rotulo === cab[i + 1]) && !cel[0].dataset.rotulo && !cel[8].dataset.rotulo && !cel[9].dataset.rotulo);
  t('guia: as horas sem toma ficam vazias (no telemóvel não aparecem)', cel.slice(1, 8).map((c) => c.childNodes.length).join('') === '0100100');
  t('os blocos são só do ecrã estreito: nunca do papel', /@media screen and \(max-width:42rem\)\{\s*\.fc-guia table/.test(html) && !/\.fc-(guia|equiv) t/.test(html.replace(/@media screen and \(max-width:42rem\)\{[^]*?\n        \}/, '').replace(/html\.escuro [^{]*\{/g, '')));
  t('a linha escondida enquanto se edita continua escondida no telemóvel', /\.fc-guia tr:not\(\.hidden\) \{ display:flex/.test(html));
  win.eval("medications = []; { const e = MEDS_BY_KEY.get('losartan'), a = e.apres.find((x) => x[2] === '50 mg'); medications.push({ id: 1, key: 'losartan', dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], peqAlmoco: '1' }); } equivShowAll = true; pendingAnalysisOptions = { price: true }; runAnalysis(false, pendingAnalysisOptions);");
  const eq = doc.querySelector('#resultsContent .fc-equiv'), cabE = eq ? [...eq.querySelectorAll('th')].map((x) => x.textContent) : [], lin = eq ? [...eq.querySelectorAll('tbody tr')] : [];
  t('«Equivalências»: um só corpo de tabela, e o custo e a diferença com o nome da coluna', !!eq && eq.querySelectorAll('tbody').length === 1 && lin.length > 1 && lin.every((r) => r.cells.length === 4 && r.cells[1].dataset.rotulo === cabE[1] && r.cells[2].dataset.rotulo === cabE[2]));
  win.closeResultsModal(); SET('equivShowAll', 'false'); SET('medications', '[]'); SET('lastAnalysisState', 'null'); SET('lastAnalysisItems', 'null'); win.renderTable();
}

secao('10c. «Adicionar lista»: a forma escrita, em qualquer substância');
{
  // as apresentações da base são trocadas por estas, no próprio sítio, e repostas no fim: não depende do que está à venda hoje
  const ap = (nome, forma, dose, preco = null) => [nome, forma, dose, '20 unidade(s)', preco, preco, preco];
  const X = { diclofenac: [ap('Voltaren', 'Supositório', '100 mg', 3.38), ap('Voltaren Retard', 'Comprimido de libertação prolongada', '100 mg', 4.88), ap('Fenil-V', 'Supositório', '100 mg', 1.83), ap('Diclofenac Generis', 'Cápsula de libertação prolongada', '100 mg', 1.5), ap('Voltaren', 'Comprimido gastrorresistente', '50 mg', 1), ap('Voltaren', 'Solução injetável', '75 mg/3 ml', 2)],
    piroxicam: [ap('Flexar', 'Supositório', '20 mg', 3.35), ap('Flexar', 'Cápsula', '20 mg', 3.38)], 'paracetamol + codeina': [ap('Dol-U-Ron Forte', 'Supositório', '1000 mg + 60 mg', 2.62), ap('Dol-u-ron Forte', 'Comprimido', '1000 mg + 60 mg', 3.18)],
    paracetamol: [ap('Supofen', 'Supositório', '500 mg'), ap('Supofen', 'Comprimido', '500 mg'), ap('Supofen', 'Supositório', '250 mg'), ap('Paracetamol Generis', 'Comprimido', '1000 mg', 1), ap('Paracetamol Azevedos', 'Solução para perfusão', '10 mg/ml')],
    desmopressina: [ap('Minirin', 'Liofilizado oral', '0.06 mg', 1.09), ap('Desmopressina Sandoz', 'Comprimido sublingual', '0.06 mg', 0)], ibuprofeno: [ap('Nurofen Musc', 'Emplastro medicamentoso', '200 mg'), ap('Nurofen Xpress', 'Cápsula mole', '200 mg'), ap('Brufen', 'Comprimido revestido por película', '600 mg', 2), ap('Brufen', 'Cápsula mole', '400 mg', 2), ap('Brufen', 'Comprimido revestido por película', '400 mg', 2)],
    iodopovidona: [ap('Betadine', 'Solução cutânea', '100 mg/ml'), ap('Betadine', 'Solução para gargarejar', '100 mg/ml'), ap('Betadine', 'Solução vaginal', '100 mg/ml')], cetirizina: [ap('Zyrtec', 'Comprimido revestido por película', '10 mg'), ap('Cetix', 'Comprimido para chupar', '10 mg')],
    hidrocortisona: [ap('Proctorrane', 'Pomada retal', '10 mg/g', 1), ap('Pandermil', 'Creme', '10 mg/g', 2), ap('Pandermil', 'Pomada', '10 mg/g', 2)],
    'metamizol sodico': [ap('Metamizol Basi', 'Solução injetável', '500 mg/ml'), ap('Dolocalma', 'Gotas orais, solução', '500 mg/ml')], colecalciferol: [ap('Deltius', 'Solução oral', '25000 U.I./2.5 ml', 5), ap('Deltius', 'Cápsula', '25000 U.I.', 5)],
    latanoprost: [ap('Xalatan', 'Colírio, solução', '0.05 mg/ml', 5)], betametasona: [ap('Diprosone', 'Creme', '0.5 mg/g', 2), ap('Diprosone', 'Pomada', '0.5 mg/g', 2)], bisacodilo: [ap('Dulcolax', 'Supositório', '10 mg'), ap('Dulcolax', 'Comprimido revestido', '5 mg')],
    furosemida: [ap('Lasix', 'Comprimido', '40 mg', 1), ap('Lasix', 'Solução injetável', '20 mg/2 ml')], pantoprazol: [ap('Pantoprazol Generis', 'Comprimido gastrorresistente', '40 mg', 2), ap('Pantoc', 'Comprimido gastrorresistente', '40 mg', 3), ap('Pantoc IV', 'Pó para solução injetável', '40 mg')], fluconazol: [ap('Fluconazol Generis', 'Cápsula', '150 mg', 2)],
    venlafaxina: [ap('Venlafaxina Generis', 'Comprimido', '37.5 mg', 1), ap('Venlafaxina Krka', 'Comprimido de libertação prolongada', '37.5 mg', 2), ap('Efexor XR', 'Cápsula de libertação prolongada', '37.5 mg', 1), ap('Efexor XR', 'Cápsula de libertação prolongada', '75 mg', 1), ap('Venlafaxina toLife', 'Comprimido revestido por película', '75 mg', 3)],
    fentanilo: [ap('Abstral', 'Comprimido sublingual', '100 µg', 5), ap('Fentanilo Mylan', 'Adesivo transdérmico', '100 µg/h', 5), ap('PecFent', 'Solução para pulverização nasal', '100 µg/dose', 9), ap('Abstral', 'Comprimido sublingual', '200 µg', 5)], buprenorfina: [ap('Buprenorfina Generis', 'Comprimido sublingual', '8 mg', 5), ap('Transtec', 'Adesivo transdérmico', '35 µg/h', 5)],
    rivastigmina: [ap('Exelon', 'Adesivo transdérmico', '9.5 mg/24 h', 5), ap('Exelon', 'Cápsula', '3 mg', 5)], budesonida: [ap('Pulmicort', 'Pó para inalação', '200 µg/dose', 5), ap('Entocort', 'Cápsula de libertação prolongada', '3 mg', 5)] };
  // «certo» começa pela substância: sem ela na base, esse ensaio não corre
  const falta = foraDaBase(Object.keys(X)); falta.forEach((k) => { delete X[k]; }); const corre = ([, certo]) => !falta.some((k) => certo.includes(k + ' | '));
  const M = G('MEDS_BY_KEY'), eram = {}; for (const k of Object.keys(X)) { const l = M.get(k).apres; eram[k] = l.splice(0, l.length); } SET('LIST_NAME_INDEX', 'null');
  const por = (f) => Object.keys(X).forEach((k) => { const l = M.get(k).apres; l.splice(0, l.length, ...f(X[k])); });
  const ver = (p) => p.key + ' | ' + (p.apresIdx == null ? '-' : p.entry.apres[p.apresIdx].slice(0, 2).join(', ')) + (p.suggested ? ' ?' : '');
  const LISTAS = [
    ['Voltaren 100 mg supositório ao deitar', 'diclofenac | Voltaren, Supositório'], ['Flexar 20 mg supositório ao deitar', 'piroxicam | Flexar, Supositório'], ['Paracetamol + codeína 1000 mg + 60 mg supositório ao deitar', 'paracetamol + codeina | Dol-U-Ron Forte, Supositório'],
    ['Supofen 500 mg supositório ao deitar', 'paracetamol | Supofen, Supositório'], ['Desmopressina 0,06 mg sublingual ao deitar', 'desmopressina | Desmopressina Sandoz, Comprimido sublingual'], ['Nurofen Musc 200 mg emplastro ao deitar', 'ibuprofeno | Nurofen Musc, Emplastro medicamentoso'],
    // sem marca, no plural e abreviada
    ['Diclofenac 100 mg supositório ao deitar', 'diclofenac | Fenil-V, Supositório'], ['Voltaren 100 mg supositórios ao deitar', 'diclofenac | Voltaren, Supositório'], ['Voltaren 100 mg supos. ao deitar', 'diclofenac | Voltaren, Supositório'], ['Voltaren 100 mg supp ao deitar', 'diclofenac | Voltaren, Supositório'],
    // só «sup», «IM», «IV» ou «SC» a mudar a forma: é para confirmar
    ['Voltaren 100 mg sup ao deitar', 'diclofenac | Voltaren, Supositório ?'], ['Voltaren 100 mg 1 sup. ao deitar', 'diclofenac | Voltaren, Supositório ?'],
    ['Desmopressina 0,06 mg SL ao deitar', 'desmopressina | Desmopressina Sandoz, Comprimido sublingual'], ['Metamizol sódico 500 mg/ml amp. em SOS', 'metamizol sodico | Metamizol Basi, Solução injetável'], ['Metamizol sódico 500 mg/ml 1 ampola em SOS', 'metamizol sodico | Metamizol Basi, Solução injetável'], ['Metamizol sódico 500 mg/ml IM em SOS', 'metamizol sodico | Metamizol Basi, Solução injetável ?'], ['Metamizol sódico 500 mg/ml amp. IM em SOS', 'metamizol sodico | Metamizol Basi, Solução injetável'], ['Pantoprazol 40 mg injetável', 'pantoprazol | Pantoc IV, Pó para solução injetável'], ['Pantoprazol 40 mg IV', 'pantoprazol | Pantoc IV, Pó para solução injetável ?'], ['Pantoc IV 40 mg', 'pantoprazol | Pantoc IV, Pó para solução injetável'],
    // o nome do produto diz a forma
    ['Nurofen Musc 200 mg ao deitar', 'ibuprofeno | Nurofen Musc, Emplastro medicamentoso'], ['Voltaren Retard 100 mg ao deitar', 'diclofenac | Voltaren Retard, Comprimido de libertação prolongada'], ['Desmopressina Sandoz 0,06 mg ao deitar', 'desmopressina | Desmopressina Sandoz, Comprimido sublingual'],
    // a forma escrita não existe nessa dose, ou há duas que não se entendem: fica por escolher ou «sugerido»
    ['Voltaren 50 mg supositório ao deitar', 'diclofenac | - ?'], ['Brufen 600 mg supositório ao deitar', 'ibuprofeno | - ?'], ['Supofen 250 mg comprimidos ao deitar', 'paracetamol | - ?'], ['Paracetamol 1000 mg injetável em SOS', 'paracetamol | - ?'], ['Brufen 600 mg SL ao deitar', 'ibuprofeno | - ?'], ['Voltaren 100 mg comprimidos e supositórios', 'diclofenac | - ?'], ['Brufen 600 mg gel ao deitar', 'ibuprofeno | Brufen, Comprimido revestido por película ?'],
    // sem forma escrita: a de engolir, sem mais nada
    ['Voltaren 100 mg ao deitar', 'diclofenac | Voltaren Retard, Comprimido de libertação prolongada ?'], ['Diclofenac 100 mg ao deitar', 'diclofenac | Diclofenac Generis, Cápsula de libertação prolongada ?'], ['Diclofenac 50 mg ao deitar', 'diclofenac | Voltaren, Comprimido gastrorresistente'], ['Flexar 20 mg ao deitar', 'piroxicam | Flexar, Cápsula'], ['Supofen 500 mg ao deitar', 'paracetamol | Supofen, Comprimido'], ['Desmopressina 0,06 mg ao deitar', 'desmopressina | Minirin, Liofilizado oral'],
    // palavras das tomas, do nome ou do motivo que não são a forma
    ['Supofen 250 mg 1 comprimido ao deitar', 'paracetamol | Supofen, Supositório'], ['Dulcolax 10 mg 1 comprimido ao deitar', 'bisacodilo | Dulcolax, Supositório'], ['Flexar 20 mg 1 comprimido ao deitar', 'piroxicam | Flexar, Cápsula'], ['Xalatan 0,05 mg/ml 1 gota ao deitar', 'latanoprost | Xalatan, Colírio, solução'], ['Xalatan 0,05 mg/ml gotas ao deitar', 'latanoprost | Xalatan, Colírio, solução'],
    ['Deltius 25000 UI/2,5 ml 1 ampola ao almoço', 'colecalciferol | Deltius, Solução oral'], ['Furosemida 40 mg em jejum (NYHA IV)', 'furosemida | Lasix, Comprimido'], ['Pantoprazol 40 mg em jejum (esofagite grau IV)', 'pantoprazol | Pantoprazol Generis, Comprimido gastrorresistente'], ['Fluconazol 150 mg ao jantar (candidíase vaginal)', 'fluconazol | Fluconazol Generis, Cápsula'], ['Fluconazol 150 mg cp ao jantar', 'fluconazol | Fluconazol Generis, Cápsula'],
    // a mesma via, outra forma
    ['Diprosone 0,5 mg/g pomada ao deitar', 'betametasona | Diprosone, Pomada'], ['Diprosone 0,5 mg/g creme ao deitar', 'betametasona | Diprosone, Creme'], ['Diprosone 0,5 mg/g ao deitar', 'betametasona | Diprosone, Creme'],
    ['Brufen 400 mg comprimidos ao deitar', 'ibuprofeno | Brufen, Comprimido revestido por película'], ['Brufen 400 mg 1 comprimido ao deitar', 'ibuprofeno | Brufen, Cápsula mole'], ['Desmopressina 0,06 mg comprimidos ao deitar', 'desmopressina | Minirin, Liofilizado oral'], ['Betadine 100 mg/ml gargarejar ao deitar', 'iodopovidona | Betadine, Solução para gargarejar'],
    ['Betadine 100 mg/ml solução vaginal ao deitar', 'iodopovidona | Betadine, Solução vaginal'], ['Cetirizina 10 mg comprimidos para chupar ao deitar', 'cetirizina | Cetix, Comprimido para chupar'], ['Cetirizina 10 mg comprimidos ao deitar', 'cetirizina | Zyrtec, Comprimido revestido por película'],
    ['Hidrocortisona 10 mg/g pomada ao deitar', 'hidrocortisona | Pandermil, Pomada'], ['Hidrocortisona 10 mg/g pomada retal ao deitar', 'hidrocortisona | Proctorrane, Pomada retal'],
    // a libertação prolongada não passa a normal, e a forma escrita por inteiro é essa
    ['Venlafaxina XR 37,5 mg comprimidos ao jantar', 'venlafaxina | Venlafaxina Krka, Comprimido de libertação prolongada'], ['Venlafaxina 37,5 mg comprimido de libertação prolongada ao jantar', 'venlafaxina | Venlafaxina Krka, Comprimido de libertação prolongada'],
    ['Venlafaxina 37,5 mg comprimidos ao jantar', 'venlafaxina | Venlafaxina Generis, Comprimido'], ['Venlafaxina XR 75 mg comprimidos ao jantar', 'venlafaxina | Efexor XR, Cápsula de libertação prolongada'], ['Venlafaxina 75 mg comprimido revestido por película ao jantar', 'venlafaxina | Venlafaxina toLife, Comprimido revestido por película'],
    // adesivo, penso, inalador e nasal: se não houver nessa dose, fica por escolher
    ['Fentanilo 100 mcg adesivo de 3 em 3 dias', 'fentanilo | - ?'], ['Fentanilo 100 mcg nasal em SOS', 'fentanilo | - ?'], ['Buprenorfina 8 mg adesivo ao deitar', 'buprenorfina | - ?'], ['Brufen 600 mg emplastro ao deitar', 'ibuprofeno | - ?'], ['Brufen 600 mg inalador ao deitar', 'ibuprofeno | - ?'], ['Brufen 600 mg nebulização ao deitar', 'ibuprofeno | - ?'],
    ['Fentanilo 100 mcg/h adesivo', 'fentanilo | Fentanilo Mylan, Adesivo transdérmico'], ['Fentanilo 100 mcg/h', 'fentanilo | Fentanilo Mylan, Adesivo transdérmico'], ['Rivastigmina 9,5 mg/24 h adesivo', 'rivastigmina | Exelon, Adesivo transdérmico'], ['Budesonida 200 mcg/dose inalador', 'budesonida | Pulmicort, Pó para inalação'], ['Budesonida 200 mcg/dose 2 inalações ao deitar', 'budesonida | Pulmicort, Pó para inalação'],
    // 100 µg é o sublingual, 100 µg/h é o adesivo: sem marca nem forma, fica por escolher
    ['Fentanilo 100 em SOS', 'fentanilo | - ?'], ['Fentanilo 100 mcg em SOS', 'fentanilo | - ?'], ['Abstral 100 mcg em SOS', 'fentanilo | Abstral, Comprimido sublingual'], ['Fentanilo 100 mcg sublingual em SOS', 'fentanilo | Abstral, Comprimido sublingual'], ['Fentanilo 200 mcg em SOS', 'fentanilo | Abstral, Comprimido sublingual'],
    // o motivo, ou a forma que não é
    ...['NYHA III-IV', 'NYHA III/IV', 'DRC IV', 'Killip IV', 'EAM/IM', 'IM em 2019', 'teve IM'].map((m) => ['Pantoprazol 40 mg em jejum (' + m + ')', 'pantoprazol | Pantoprazol Generis, Comprimido gastrorresistente']),
    ...['quadrante sup.', 'infeção resp. sup.', 'prolapso retal', 'tenesmo retal', 'sangramento retal', 'sem supositórios'].map((m) => ['Supofen 500 mg ao deitar (' + m + ')', 'paracetamol | Supofen, Comprimido']) ];
  const FOTOS = [['Fentanilo 100 mcg', 'fentanilo | - ?'], ['Fentanilo\n100 mcg\nComprimido sublingual', 'fentanilo | Abstral, Comprimido sublingual ?'], ['Fentanilo Mylan\n100 mcg/h\nAdesivo transdérmico', 'fentanilo | Fentanilo Mylan, Adesivo transdérmico ?'], ['Voltaren\n100 mg\nSupositórios', 'diclofenac | Voltaren, Supositório ?'], ['Voltaren 100 mg', 'diclofenac | Voltaren Retard, Comprimido de libertação prolongada ?'], ['Supofen 500 mg\nComprimidos', 'paracetamol | Supofen, Comprimido ?'],
    // uma lista fotografada: a forma de uma linha não passa para a outra
    ['Supofen 500 mg\nVoltaren 100 mg supositório\nFluconazol 150 mg', 'paracetamol | Supofen, Comprimido ?; diclofenac | Voltaren, Supositório ?; fluconazol | Fluconazol Generis, Cápsula ?']];
  for (const [qual, f] of [['', (l) => l], [' (outra ordem)', (l) => [...l].reverse()]]) {
    por(f);
    for (const [x, certo] of LISTAS.filter(corre)) { const deu = win.buildPendingItems(x).map(ver).join('; '); t(`lista: «${x}» → ${certo}${qual} ` + (deu === certo ? '' : `(deu: ${deu})`), deu === certo); }
    for (const [x, certo] of FOTOS.filter(corre)) { const deu = win.scanTextForMeds(x).map(ver).sort().join('; '), c = certo.split('; ').sort().join('; '); t(`fotografia: «${x.replace(/\n/g, ' / ')}» → ${certo}${qual} ` + (deu === c ? '' : `(deu: ${deu})`), deu === c); }
    const linhas = (k) => { win.populateDoseOptions(M.get(k), null); return [...doc.getElementById('formDose').options].filter((o) => o.value !== '').map((o) => o.textContent).join('; '); };
    if (X.diclofenac) t('no formulário, o diclofenac 100 mg tem uma linha para cada forma' + qual + ' ' + linhas('diclofenac'), linhas('diclofenac') === '50 mg; 75 mg/3 ml; 100 mg (oral); 100 mg (supositório)');
    if (X.piroxicam) t('no formulário, o piroxicam tem uma só linha' + qual, linhas('piroxicam') === '20 mg');
  }
  for (const k of Object.keys(X)) { const l = M.get(k).apres; l.splice(0, l.length, ...eram[k]); } SET('LIST_NAME_INDEX', 'null'); win.closeListModal();
}

secao('11. Contador de caracteres');
{
  const inp = doc.getElementById('formMedNotes');
  const cont = doc.querySelector('[data-nota-contador="formMedNotes"]');
  t('arranca em 0/260', cont.textContent === '0/260');
  inp.value = 'abcde';
  win.atualizarContadorNota(inp);
  t('5 caracteres → 5/260', cont.textContent === '5/260');
  inp.value = 'x'.repeat(300);
  win.atualizarContadorNota(inp);
  t('trunca aos 260', inp.value.length === 260 && cont.textContent === '260/260');
  t('assinala o limite a laranja', cont.classList.contains('text-orange-600'));
  t('maxlength do textarea geral é 260', doc.getElementById('notesArea').getAttribute('maxlength') === '260');
}

secao('12. Vista de contacto');
{
  win.showView('contactView');
  const cv = doc.getElementById('contactView');
  t('vista de contacto vis\u00edvel', !cv.classList.contains('hidden'));
  t('mostra o endere\u00e7o como link', cv.querySelector('a[href="mailto:pempal@proton.me"]') !== null);
  t('sem campos de formul\u00e1rio na vista', cv.querySelectorAll('input,textarea').length === 0);
}

secao('13. Sobre: abrir/fechar secções');
{
  win.showView('aboutView');
  const btn = doc.querySelector('#aboutView button[onclick="toggleAboutSection(this)"]');
  const corpo = btn.nextElementSibling;
  t('secção começa recolhida', corpo.classList.contains('hidden'));
  win.toggleAboutSection(btn);
  t('abre ao clicar', !corpo.classList.contains('hidden'));
  t('aria-expanded actualizado', btn.getAttribute('aria-expanded') === 'true');
  win.toggleAboutSection(btn);
  t('fecha ao clicar de novo', corpo.classList.contains('hidden'));
}

secao('14. Diagnósticos agrupados');
{
  win.showView('guideContentView');
  SET('clinicalData', 'null');
  win.openClinicalModal();
  const cont = doc.getElementById('clDxContainer');
  const visiveis = [...cont.querySelectorAll('label input[data-dx]')].map(c => c.dataset.dx);
  t('IC aparece na lista', visiveis.includes('ic'));
  t('IC FEr não aparece solta', !visiveis.includes('icFer'));
  t('IC NYHA III-IV não aparece solta', !visiveis.includes('icNyha34'));
  t('DPOC aparece na lista', visiveis.includes('dpoc'));
  t('DPOC com exacerbações não aparece solta', !visiveis.includes('dpocExacerbacoes'));
  t('subopções guardadas em cofre', cont.querySelector('[data-dx-subs="ic"]') !== null);
  t('todos os ids continuam no DOM',
    [...cont.querySelectorAll('input[data-dx]')].length === Object.keys(G('DX_LABEL')).length);

  // marcar IC abre o pop-up
  const ic = cont.querySelector('input[data-dx="ic"]');
  ic.checked = true;
  win.onDxParentToggle('ic');
  t('pop-up abre ao marcar IC', !doc.getElementById('dxSubModal').classList.contains('hidden'));
  t('pop-up com 3 subopções', doc.querySelectorAll('#dxSubBody label').length === 3);
  t('título do pop-up correcto', doc.getElementById('dxSubTitle').innerText === 'Insuficiência cardíaca');

  // escolher FEr e NYHA III-IV
  const cbs = [...doc.querySelectorAll('#dxSubBody input')];
  cbs[0].checked = true; cbs[0].onchange();
  cbs[2].checked = true; cbs[2].onchange();
  win.closeDxSubModal();
  t('pop-up fechou', doc.getElementById('dxSubModal').classList.contains('hidden'));
  const resumo = cont.querySelector('[data-dx-resumo="ic"]').textContent;
  t('resumo mostra as escolhas', /fração de ejeção reduzida/.test(resumo) && /NYHA III-IV/.test(resumo));

  win.saveClinicalData();
  t('guarda o diagnóstico principal', G('clinicalData').dx.ic === true);
  t('guarda a subopção FEr', G('clinicalData').dx.icFer === true);
  t('guarda a subopção NYHA', G('clinicalData').dx.icNyha34 === true);
  t('não guarda a subopção não escolhida', !G('clinicalData').dx.icFep);

  // desmarcar o principal limpa as qualificações
  win.openClinicalModal();
  const cont2 = doc.getElementById('clDxContainer');
  t('reabre com IC marcado', cont2.querySelector('input[data-dx="ic"]').checked);
  t('reabre com FEr marcado no cofre', cont2.querySelector('[data-dx-subs="ic"] input[data-dx="icFer"]').checked);
  const ic2 = cont2.querySelector('input[data-dx="ic"]');
  ic2.checked = false;
  win.onDxParentToggle('ic');
  t('desmarcar IC limpa as subopções',
    ![...cont2.querySelectorAll('[data-dx-subs="ic"] input')].some(c => c.checked));
  win.saveClinicalData();
  t('nada de IC fica guardado', !G('clinicalData').dx.ic && !G('clinicalData').dx.icFer && !G('clinicalData').dx.icNyha34);

  // compatibilidade: guia antiga com subopção sem o principal
  SET('clinicalData', JSON.stringify({ dx: { dpocExacerbacoes: true }, duracoes: {} }));
  win.openClinicalModal();
  const cont3 = doc.getElementById('clDxContainer');
  t('subopção órfã marca o diagnóstico principal', cont3.querySelector('input[data-dx="dpoc"]').checked);
  t('subopção órfã continua marcada', cont3.querySelector('[data-dx-subs="dpoc"] input[data-dx="dpocExacerbacoes"]').checked);
}

secao('14b. Colar do DocPilot nos dados clínicos');
{
  SET('clinicalData', JSON.stringify({ tfg: 50, dx: {}, duracoes: {} }));
  win.openClinicalModal();
  const M = 'DocPilot>PEMPal 1\n';
  const AGORA = new win.Date(2026, 11, 16, 17, 30);
  const dados = { copiado: '2026-12-16T17:25', valores: { tfg: { v: 44, data: '2026-09-01' }, tas: { v: 142, data: '2026-11-20' }, k: { v: 99, data: '2026-11-20' },
                             hb: { v: 12, data: '2999-01-01' }, nada: { v: 1, data: '2026-01-01' } },
                  dx: ['hta', 'icFer', 'naoExiste', 'hta'], sugeridos: [{ id: 'depressao', codigo: 'P76' }, { id: 'hta', codigo: 'K86' }, { id: 'ansiedade', codigo: 'xx' }] };
  const lido = win.lerDoDocPilot('  ' + M + JSON.stringify(dados) + '\n', AGORA);
  t('lê o que vem depois da marca', lido !== null && !lido.antigo && lido.hora === '17:25');
  t('a marca tem de estar no início', win.lerDoDocPilot('lixo antes ' + M + JSON.stringify(dados), AGORA) === null);
  t('sem a hora de cópia não se lê', win.lerDoDocPilot(M + JSON.stringify({ ...dados, copiado: undefined }), AGORA) === null);
  const velho = win.lerDoDocPilot(M + JSON.stringify({ ...dados, copiado: '2026-12-16T17:05' }), AGORA);
  t('copiado há mais de 10 minutos: recusado (pode ser de outro utente)', velho && velho.antigo === true && velho.hora === '17:05');
  const estranho = win.lerDoDocPilot(M + JSON.stringify({ copiado: '2026-12-16T17:25',
    valores: { toString: { v: 50, data: '2026-12-01' }, constructor: { v: 50, data: '2026-12-01' }, tfg: { v: 40, data: '2025-11-01' } },
    dx: ['toString', 'constructor'], sugeridos: [{ id: 'toString', codigo: 'K86' }] }), AGORA);
  t('nomes como «toString» não passam e valores com mais de um ano ficam de fora',
    estranho && JSON.stringify(estranho.valores) === '{}' && estranho.dx.length === 0 && estranho.sugeridos.length === 0);
  t('valores fora dos limites, no futuro ou de campos que não há ficam de fora',
    JSON.stringify(lido.valores) === JSON.stringify({ tfg: { v: 44, data: '2026-09-01' }, tas: { v: 142, data: '2026-11-20' } }));
  t('diagnósticos: só os principais que existem, sem repetir', JSON.stringify(lido.dx) === '["hta"]');
  t('sugeridos: sem os já marcados nem códigos estranhos', JSON.stringify(lido.sugeridos) === '[{"id":"depressao","codigo":"P76"}]');
  t('sem a marca não se lê nada', win.lerDoDocPilot(JSON.stringify(dados), AGORA) === null && win.lerDoDocPilot(M + 'não é json', AGORA) === null);
  win.aplicarDoDocPilot(lido);
  t('campo vazio fica preenchido', doc.getElementById('clTas').value === '142');
  t('campo já preenchido não muda', doc.getElementById('clTfg').value === '50');
  t('o diagnóstico vem marcado', doc.querySelector('#clDxContainer input[data-dx="hta"]').checked);
  t('o por confirmar fica por marcar', !doc.querySelector('#clDxContainer input[data-dx="depressao"]').checked);
  const nota = doc.getElementById('clDocPilotNota');
  t('a nota diz o que entrou, o que ficou por confirmar e o que não mudou', !nota.classList.contains('hidden')
    && /TA sistólica 142 \(11\/2026\)/.test(nota.textContent) && /Depressão major \(P76\)/.test(nota.textContent)
    && /TFGe 44 .*aqui está 50/.test(nota.textContent) && /copiado às 17:25/.test(nota.textContent));
  t('a nota não usa innerHTML (só texto)', !nota.querySelector('script,img,a'));
  win.saveClinicalData();
  t('guarda com «Guardar e reanalisar»', G('clinicalData').tas === 142 && G('clinicalData').tfg === 50 && G('clinicalData').dx.hta === true);
  t('a nota some ao fechar', nota.classList.contains('hidden') && !doc.querySelector('#clinicalModal [data-docpilot]'));
  SET('clinicalData', 'null');
}

secao('14c. Dados clínicos: todos os campos que uma regra usa se podem preencher');
{
  const DX_LABEL = G('DX_LABEL'), DX_SUBS = G('DX_SUBS'), PAI = G('DX_PARENT'), REL = G('CLINICAL_REL'), MEDS = G('MEDS'), DC = G('DRUG_CLASSES');
  const opts = { dup: false, dose: false, inter: false, price: false, combo: false, stopp: true };
  const por = win.eval('(cd) => { clinicalData = cd; }');

  // --- 1. o detetor: se um campo cinzento, preenchido, mudasse a análise de uma guia, o médico não o podia dizer.
  // Corre as regras com cada fármaco da base e com pares de classes, e muda um campo cinzento de cada vez.
  const NUM = { idade: [70, 90], tfg: [5, 20, 40], tas: [80, 145, 200], tad: [60, 120], fc: [40, 55], k: [2.5, 6], na: [120], ca: [1.8, 2.9], imc: [15],
    qtc: [460, 500], fosforo: [2.5], hb: [8], sexo: ['F', 'M'], fragilidade: [true], fimVida: [true], quedaPostural: [true] };
  t('o detetor conhece todos os campos do formulário que não são diagnósticos',
    JSON.stringify([...doc.querySelectorAll('#clinicalModal [data-clrel]')].map((e) => e.dataset.clrel).sort()) === JSON.stringify(Object.keys(NUM).sort()));
  const detetar = (so, quais = (pode) => !pode) => {
    const ids = Object.keys(DX_LABEL), campos = [...ids.map((id) => ['dx', id]), ...Object.keys(NUM).map((id) => ['n', id])];
    let s = 12345; const ale = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;   // sempre os mesmos «acasos»
    const acaso = (p) => { const cd = { dx: {}, duracoes: {} }; ids.forEach((id) => { if (ale() < p) { cd.dx[id] = true; if (PAI[id]) cd.dx[PAI[id]] = true; } });
      Object.entries(NUM).forEach(([id, v]) => { if (ale() < p && id !== 'fimVida') cd[id] = v[Math.floor(ale() * v.length)]; }); return cd; };
    const copia = (cd) => ({ ...cd, dx: { ...cd.dx }, duracoes: { ...cd.duracoes } });
    const meds = G('medications'), achados = new Set();   // «campo > critério»
    const corre = (cd, set) => { por(cd); const it = []; win.runClinicalStoppStart(it, set, () => []); return it.map((i) => i.title + '|' + i.text); };
    const junta = (id, a, b) => [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))].forEach((x) => achados.add(id + ' > ' + x.split(' — ')[0]));
    const ver = (chaves, contextos) => {
      meds.length = 0; chaves.forEach((k, i) => meds.push({ id: i + 1, key: k, dci: k, comp: [k], nome: k, doseTxt: '0.25 mg', jejum: '1', sos: '' }));
      const set = new win.Set(chaves), rel = win.clinicalRelevantIds(), comTempo = new Set(win.medsComDuracaoRelevante().map((m) => m.key));
      const pode = (x, id) => rel.has(id) || (x === 'dx' && (DX_SUBS[id] || []).some(([sub]) => rel.has(sub)));
      for (const cd of contextos) {
        const base = corre(cd, set);
        for (const [x, id] of campos.filter(([x, id]) => quais(pode(x, id), id))) for (const v of x === 'dx' ? [true] : NUM[id]) {
          const a = copia(cd), b = copia(cd);   // uma sub-opção só existe com o diagnóstico dela marcado
          if (x === 'dx') { delete a.dx[id]; b.dx[id] = true; if (PAI[id]) a.dx[PAI[id]] = b.dx[PAI[id]] = true; } else { a[id] = null; b[id] = v; }
          junta(id, corre(a, set), corre(b, set));
        }
        for (const k of chaves) if (!comTempo.has(k)) for (const v of [1, 100]) { const b = copia(cd); b.duracoes[k] = v; junta('semanas ' + k, base, corre(b, set)); }
      }
    };
    const C = [{ dx: {}, duracoes: {} }, acaso(0.2), acaso(0.5)];
    ver([], [...C, ...Array.from({ length: 40 }, (_, i) => acaso(i % 2 ? 0.5 : 0.15))]);
    if (so) so.forEach((g) => ver(g, C));
    else {
      // os da base, os das classes e os escritos nas regras, mesmo que hoje não estejam à venda
      const nasRegras = [...win.runClinicalStoppStart.toString().matchAll(/'([a-z][a-z +()-]+)'/g)].map((m) => m[1]);
      new Set([...MEDS.flatMap((m) => m[2]), ...Object.values(DC).flat(), ...nasRegras]).forEach((c) => ver([c], C));
      const reps = [...new Set([...Object.values(DC).map((v) => v[0]), 'acido acetilsalicilico', 'clopidogrel'])];
      reps.forEach((a, i) => reps.slice(i + 1).forEach((b, j) => ver([a, b], [C[(i + j) % 3]])));
    }
    return [...achados].sort();
  };
  // Regra do médico: um campo só abre se servir para os fármacos da guia; «*» só se um START o pede com o fármaco AUSENTE.
  // Ficam fechados de propósito, porque o START aparece na mesma sem eles (só o afinam ou calam):
  const SO_AFINAM = ['fragilidade > START B1', 'fragilidade > START B2', 'insufResp > START G2'];
  // E o tempo do AAS (STOPP C3): a regra usa o mais longo dos dois, e pergunta-se só o do clopidogrel.
  const achados = detetar().filter((x) => !SO_AFINAM.includes(x));
  t('nenhum campo cinzento mudaria a análise (achados: ' + achados.join(', ') + ')', achados.join() === 'semanas acido acetilsalicilico > STOPP C3');
  {
    // O contrário: cada campo «*» tem de mudar um START numa guia sem fármacos. Estes já eram «*» e só servem STOPP, ou todas as regras:
    const JA_ERAM = ['dm2', 'hta', 'ic', 'icFep', 'idade', 'tsv'];
    const servem = new Set(detetar([], (pode, id) => REL[id] === '*').map((x) => x.split(' > ')).filter(([, c]) => /^START/.test(c)).map(([id]) => id));
    const semRazao = Object.keys(REL).filter((id) => REL[id] === '*' && !servem.has(id)).sort();
    t('só está sempre aberto o que um START pede sem o fármaco na guia (sem razão: ' + semRazao.join(', ') + ')', semRazao.join() === JA_ERAM.join());
  }
  {
    const antes = { gave: REL.gave, depressao: REL.depressao };
    delete REL.gave; REL.depressao = ['Antidepressivos'];
    t('o detetor apanha um campo por ligar e um ligado ao contrário', detetar([['clopidogrel']]).filter((x) => !SO_AFINAM.includes(x)).join() === 'depressao > START D2,gave > STOPP F6');
    Object.assign(REL, antes);
  }

  // --- 2. pelo formulário: marcar, guardar e ver o aviso
  const abre = (...comps) => {
    SET('medications', '[]'); por(null);
    comps.forEach((c, i) => { const m = MEDS.find((x) => x[0] === c) || MEDS.find((x) => x[2].includes(c)) || [c, c, [c], [[c, 'Comprimido', '10 mg', '30 unidade(s)', 1, 1, 1]]], a = m[3][0];   // se sair do mercado, o ensaio continua
      G('medications').push({ id: i + 1, key: m[0], dci: m[1], comp: m[2], nome: a[0], forma: a[1], doseTxt: a[2], emb: a[3], pvp: a[4], pu: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }); });
    win.runAnalysis(true, opts); win.openClinicalModal();
  };
  const caixa = (id) => doc.querySelector(`#clDxContainer label input[data-dx="${id}"]`);
  const popup = () => !doc.getElementById('dxSubModal').classList.contains('hidden');
  const marca = (id, sub) => {
    caixa(id).click();
    if (sub) { const l = [...doc.querySelectorAll('#dxSubBody label')].find((x) => x.textContent === DX_LABEL[sub]); if (popup() && l) l.querySelector('input').click(); }
    if (popup()) win.closeDxSubModal();
  };
  // nos campos de números é o rótulo que fica cinzento (a caixa nunca se fecha)
  const aberto = (id) => { const e = doc.querySelector(`#clinicalModal [data-clrel="${id}"]`); return e ? !e.classList.contains('opacity-40') : !caixa(id).disabled; };
  const escreve = (id, v) => { const e = doc.getElementById(id), rot = e.closest('div').querySelector('[data-clrel]'); if (aberto(rot.dataset.clrel)) e.value = String(v); };
  const tempo = (c) => [...doc.querySelectorAll('#clDurContainer input[data-dur]')].find((e) => e.dataset.dur.split(' + ').includes(c));
  const guarda = () => win.saveClinicalData();
  const aviso = (re) => G('lastAnalysisItems').find((i) => re.test(i.title));

  abre('acido acetilsalicilico', 'clopidogrel');
  const C3 = 'Na prevenção secundária do AVC, acima de 4 semanas não há benefício provado face ao clopidogrel sozinho. Exceções: stent coronário nos últimos 12 meses, síndrome coronária aguda ou estenose carotídea sintomática de alto grau.';
  let c3 = aviso(/^STOPP C3 /);
  t('C3: sem o tempo, pergunta-o, com nível médio e sem o botão de remover', !!c3 && c3.sev === 'med' && !c3.fix && c3.text === 'AAS com clopidogrel: confirme há quanto tempo e porquê. ' + C3);
  marca('dac', 'stentRecente'); guarda();
  t('C3: com stent recente marcado, o aviso desaparece', G('clinicalData').dx.stentRecente === true && !aviso(/^STOPP C3 /));
  abre('acido acetilsalicilico', 'clopidogrel');
  t('C3: pergunta as semanas do clopidogrel e não as do AAS', !!tempo('clopidogrel') && !tempo('acido acetilsalicilico'));
  tempo('clopidogrel').value = '3'; guarda();
  t('C3: 3 semanas de associação não avisam', !aviso(/^STOPP C3 /));
  win.openClinicalModal(); tempo('clopidogrel').value = '4'; guarda(); t('C3: 4 semanas ainda não avisam', !aviso(/^STOPP C3 /));
  win.openClinicalModal(); tempo('clopidogrel').value = '60'; guarda();
  c3 = aviso(/^STOPP C3 /);
  t('C3: 60 semanas avisam, com o tempo e as exceções, sem o botão de remover o clopidogrel', !!c3 && c3.sev === 'high' && !c3.fix && c3.text === 'AAS com clopidogrel há 60 semanas. ' + C3);
  abre('acido acetilsalicilico'); t('AAS sozinho: não pede semanas nem abre a janela do stent', !tempo('acido acetilsalicilico') && (marca('dac'), !popup()));

  abre('varfarina'); marca('tev', 'tevProvocadoResolvido'); guarda();
  t('C8/C9: com varfarina, marca-se o episódio provocado e avisa', /aos 6 meses\. Depois de uma embolia pulmonar, aos 12 meses\.$/.test((aviso(/^STOPP C8\/C9 /) || {}).text));
  win.openClinicalModal(); tempo('varfarina').value = '30'; guarda(); t('C8/C9: 30 semanas não avisam', !aviso(/^STOPP C8\/C9 /));
  win.openClinicalModal(); tempo('varfarina').value = '60'; guarda(); t('C8/C9: 60 semanas avisam', /há 60 semanas/.test((aviso(/^STOPP C8\/C9 /) || {}).text));

  { // START H3: só um suplemento de vitamina D (colecalciferol ou calcifediol, sozinho ou em associação) cala o aviso; o calcitriol, em cápsula ou pomada, não
    const h3 = (chave, forma) => { abre(chave); if (forma) { const e = MEDS.find((m) => m[0] === chave), a = e[3].find((p) => forma.test(p[1])) || ['Inventado', 'Pomada', '3 µg/g']; Object.assign(G('medications')[0], { nome: a[0], forma: a[1], doseTxt: a[2] }); }
      marca('osteoporose'); guarda(); return !!aviso(/^START H3 /); };
    const comVitD = MEDS.filter((m) => m[2].some((c) => /^(colecalciferol|calcifediol)$/.test(c))).map((m) => m[0]);
    t('H3: o calcitriol, em cápsula ou em pomada, não cala o aviso', h3('calcitriol') && h3('calcitriol', /pomada/i));
    t(`H3: o colecalciferol e o calcifediol, sozinhos ou em associação (${comVitD.length}), calam o aviso`, ['colecalciferol', 'calcifediol'].every((c) => comVitD.includes(c)) && comVitD.length > 2 && !comVitD.some((c) => h3(c)));
  }

  for (const [comp, dx, sub, cod] of [['clopidogrel', 'gave', '', 'STOPP F6'], ['apixabano', 'gave', '', 'STOPP F6'], ['ciprofloxacina', 'bacteriuriaAssintomatica', '', 'STOPP I8'], ['pivmecilinam', 'bacteriuriaAssintomatica', '', 'STOPP I8'],
    ['furosemida', 'edemaMaleolar', '', 'STOPP B8'], ['ropinirol', 'parkinsonismo', 'parkinsonismoInduzido', 'STOPP D23'], ['lidocaina', 'artrose', '', 'STOPP L4'],
    ['hidroxizina', 'insonia', '', 'STOPP D25'], ['sertralina', 'hemorragiaRisco', '', 'STOPP D7'], ['cloropromazina', 'demencia', '', 'STOPP D21'],
    ['paracetamol', 'depressao', '', 'START D2'], ['paracetamol', 'ansiedade', '', 'START D5'], ['paracetamol', 'refluxo', '', 'START F1'], ['paracetamol', 'obstipacao', '', 'START F5'],
    ['paracetamol', 'ar', '', 'START H1'], ['paracetamol', 'parkinsonismo', 'parkinsonIdiopatica', 'START D1']]) {
    abre(comp); const re = new RegExp('^' + cod + ' '), antes = !!aviso(re); marca(dx, sub); guarda();
    t(`${cod}: com ${comp}, marca-se «${DX_LABEL[sub || dx]}» e avisa`, !antes && G('clinicalData').dx[sub || dx] === true && !!aviso(re));
  }
  for (const [campos, cod] of [[{ clTas: 170, clTad: 95 }, 'START B1'], [{ clTfg: 20, clCa: 1.9 }, 'START E1'], [{ clTfg: 20, clFosforo: 2.1 }, 'START E2']]) {
    abre('paracetamol'); Object.entries(campos).forEach(([id, v]) => escreve(id, v)); guarda();
    t(`${cod}: os valores escrevem-se sem o fármaco na guia e avisa`, !!aviso(new RegExp('^' + cod + ' ')));
  }
  abre('paracetamol'); marca('anemiaSintomatica'); escreve('clTfg', 20); escreve('clHb', 8); guarda(); t('START E3: a hemoglobina escreve-se e avisa', !!aviso(/^START E3 /));

  abre('colquicina'); marca('gota'); tempo('colquicina').value = '8'; guarda(); t('H6: colquicina há 8 semanas não avisa', !aviso(/^STOPP H6 /));
  win.openClinicalModal(); tempo('colquicina').value = '20'; guarda(); t('H6: colquicina há 20 semanas avisa', /há 20 semanas/.test((aviso(/^STOPP H6 /) || {}).text));

  // START H5 e K1
  const h5 = (comps, ...marcas) => { abre(...comps); marcas.forEach((x) => marca(...x)); guarda(); return !!aviso(/^START H5 /); };
  t('H5: défice de vitamina D com «não sai de casa, quedas ou osteopenia» avisa', h5(['paracetamol'], ['defVitD', 'defVitDRisco']));
  t('H5: défice com «Quedas recorrentes» também', h5(['paracetamol'], ['defVitD'], ['quedas']));
  t('H5: só o défice, ou só as quedas, não avisa', !h5(['paracetamol'], ['defVitD']) && !h5(['paracetamol'], ['quedas']));
  const comD = MEDS.filter((x) => x[2].length > 1 && x[2].some((c) => /^(colecalciferol|calcifediol)$/.test(c))).map((x) => x[0]);
  t(`H5: quem já toma colecalciferol ou calcifediol, sozinho ou em associação (${comD.length}), não tem aviso`, comD.length > 0 && !['colecalciferol', 'calcifediol', ...comD].some((c) => h5([c], ['defVitD', 'defVitDRisco'])));
  t('H5: o calcitriol não é suplemento de vitamina D, não cala o aviso', h5(['calcitriol'], ['defVitD', 'defVitDRisco']));
  const k1 = (comps, sub = 'dorModGraveSemResposta') => { abre(...comps); marca('dorModGrave', sub); guarda(); return !!aviso(/^START K1 /); };
  t('K1: dor moderada a grave que não cede avisa, sem opioide e com opioide fraco (codeína, tramadol)', k1(['paracetamol']) && k1(['codeina']) && k1(['tramadol']));
  t('K1: com um opioide forte não avisa', !['morfina', 'fentanilo', 'buprenorfina', 'oxicodona', 'tapentadol'].some((c) => k1([c])));
  t('K1: só «dor moderada a grave», sem dizer que o resto falhou, não avisa', !k1(['paracetamol'], ''));
  abre('paracetamol'); marca('defVitD', 'defVitDRisco'); marca('dorModGrave', 'dorModGraveSemResposta'); doc.getElementById('clFimVida').checked = true; guarda();
  t('H5 e K1: em fim de vida não aparecem, como os outros START', !aviso(/^START (H5|K1) /) && !!aviso(/^START não aplicado/));

  // --- 3. a janela das qualificações só abre se houver alguma que se possa marcar
  const icone = (id) => !doc.querySelector(`#clDxContainer [data-dx-editar="${id}"]`).classList.contains('hidden');
  abre('paracetamol'); caixa('hta').click();
  t('Hipertensão sem betabloqueador: fica marcada, sem janela nem ícone', caixa('hta').checked && !popup() && !icone('hta'));
  guarda(); t('Hipertensão: fica guardada', G('clinicalData').dx.hta === true);
  abre('bisoprolol'); caixa('hta').click();
  t('Hipertensão com betabloqueador: a janela abre, com a opção por marcar', popup() && icone('hta') && !doc.querySelector('#dxSubBody input').disabled);
  win.closeDxSubModal(); guarda();
  t('uma janela aberta tem sempre pelo menos uma opção que se pode marcar', [['paracetamol'], ['varfarina'], ['clopidogrel'], ['bisoprolol'], ['estradiol']].every((g) => {
    abre(...g); return Object.keys(DX_SUBS).every((id) => { if (caixa(id).disabled) return true; caixa(id).click(); const bem = !popup() || [...doc.querySelectorAll('#dxSubBody input')].some((c) => !c.disabled); if (popup()) win.closeDxSubModal(); return bem; });
  }));
  // --- 4. o que não serve para a guia fica fechado
  abre('paracetamol');
  t('só com paracetamol: fechado o que pede um fármaco que não está na guia', ['fragilidade', 'insufResp', 'gave', 'bacteriuriaAssintomatica', 'edemaMaleolar', 'tev', 'insonia', 'artrose', 'hemorragiaRisco', 'qtc', 'k', 'na', 'fc'].every((id) => !aberto(id)));
  t('«Quedas recorrentes» está sempre aberto: conta para o START H5', aberto('quedas'));
  abre('sinvastatina'); t('fragilidade abre com uma estatina', aberto('fragilidade'));
  abre('diazepam'); t('insuficiência respiratória abre com uma benzodiazepina', aberto('insufResp'));

  // --- 5. nomes: o dabigatrano e o sacubitril/valsartan são reconhecidos
  const D = 'dabigatrano etexilato';
  abre(D); marca('fa'); guarda(); t('dabigatrano na FA: não diz que falta anticoagulante', !aviso(/^START C1 /));
  abre(D, 'acido acetilsalicilico'); marca('fa'); escreve('clTfg', 25); guarda();
  t('dabigatrano: C4 (com AAS na FA) e E2 (TFGe < 30), com o botão de remover o dabigatrano', !!aviso(/^STOPP C4 /) && ((aviso(/^STOPP E2 /) || {}).fix || { ids: [] }).ids.join() === '1');
  abre(D); marca('gave'); marca('tev', 'tevProvocadoResolvido'); tempo(D).value = '60'; guarda(); t('dabigatrano: F6 e C8/C9, com as semanas', !!aviso(/^STOPP F6 /) && /há 60 semanas/.test((aviso(/^STOPP C8\/C9 /) || {}).text));
  abre(D, 'verapamilo'); t('dabigatrano com verapamilo: C13/C14', !!aviso(/^STOPP C13\/C14 /));
  abre(D, 'ibuprofeno'); t('dabigatrano com AINE: C10', !!aviso(/^STOPP C10 /));
  abre(D, 'apixabano'); win.runAnalysis(true, { ...opts, dup: true }); t('dabigatrano com apixabano: duplicação de classe', !!aviso(/^Duplicação de classe: Anticoagulantes$/));
  const ferB9 = (c) => { abre(c); marca('ic', 'icFer'); guarda(); return !!aviso(/^START B9 /); };
  t('START B9: não sugere sacubitril/valsartan a quem já o toma', ferB9('ramipril') && !ferB9('sacubitril + valsartan'));
  win.closeClinicalModal(); SET('medications', '[]'); por(null); SET('lastAnalysisState', 'null');
}

secao('14d. Os nomes usados nas regras existem na base');
{
  // A base escreve «dabigatrano etexilato» e as regras procuravam «dabigatrano»: ninguém era reconhecido, sem erro nenhum.
  const base = new Set(G('MEDS').flatMap((m) => m[2])), DC = G('DRUG_CLASSES');
  const codigo = win.runClinicalStoppStart.toString(), usados = new Map();
  const usa = (n, onde) => { if (!usados.has(n)) usados.set(n, onde); };
  Object.entries(DC).forEach(([c, v]) => v.forEach((n) => usa(n, 'classe ' + c)));
  ['DOSE_MAX_DIA', 'DOSE_MAX_SEMANA', 'DOSE_MAX_IDOSO', 'DOSE_MAX_TFG'].forEach((c) => Object.keys(G(c)).forEach((n) => usa(n, c)));
  Object.values(G('CLINICAL_REL')).flat().filter((x) => typeof x === 'string' && x[0] === '@').forEach((x) => usa(x.slice(1), 'CLINICAL_REL'));
  [...html.matchAll(/(?:\btem|compSet\.has|compSet\]\.includes|presentes\.has)\('([^']+)'\)/g)].forEach((m) => usa(m[1], 'regra'));
  // listas de fármacos dentro das regras: ['a','b',…].includes(…) e const NOME=['a','b',…]
  [...codigo.matchAll(/\[((?:\s*'[a-z][^']*',?)+)\]\s*(?:\.includes|;)/g)].forEach((m) => [...m[1].matchAll(/'([^']+)'/g)].forEach((x) => usa(x[1], 'lista de uma regra')));
  t('há nomes para conferir, de todos os sítios', usados.size > 250 && ['classe Anticoagulantes', 'DOSE_MAX_DIA', 'regra', 'lista de uma regra'].every((o) => [...usados.values()].includes(o)));
  t('nenhuma regra procura uma associação («a + b»): as regras veem os componentes, um a um', [...usados.keys()].filter((n) => n.includes(' + ')).join() === '');
  // Nome parecido: o da base tem todas as palavras do nosso («dabigatrano» → «dabigatrano etexilato»), ou o contrário, se nenhuma
  // regra conhecer o da base. «dinitrato de isossorbida» não se confunde com o mononitrato. O «ferro» da base não é a carboximaltose.
  const palavras = (n) => n.split(/[^a-z0-9]+/).filter((p) => p.length > 3), dentro = (a, b) => a.length > 0 && a.every((p) => b.includes(p));
  const parecido = (n) => [...base].filter((b) => dentro(palavras(n), palavras(b)) || (b !== 'ferro' && !usados.has(b) && dentro(palavras(b), palavras(n))));
  const faltam = [...usados].filter(([n]) => !base.has(n)), trocados = faltam.filter(([n]) => parecido(n).length);
  // Nome trocado: não existe na base, mas há lá um parecido. Um fármaco que sai do mercado não deixa parecido e só se mostra. À noite,
  // no GitHub, nem um nome trocado pára a atualização: fica um aviso, e o ensaio falha da próxima vez que alguém o correr no computador.
  const dizer = trocados.map(([n, o]) => `«${n}» (${o}) → na base: ${parecido(n).join(', ')}`).join(' | ');
  if (process.env.GITHUB_ACTIONS && trocados.length) console.log('::warning::PEMPal: nomes das regras que não existem na base: ' + dizer);
  t('os nomes das regras são os da base: ' + dizer, trocados.length === 0 || !!process.env.GITHUB_ACTIONS);
  if (faltam.length) console.log('  (fora do mercado, sem efeito: ' + faltam.filter((x) => !trocados.includes(x)).map(([n]) => n).join(', ') + ')');
}

secao('15. Análise: STOPP/START e equivalências');
{
  SET('clinicalData', 'null');
  SET('medications', '[]');
  const add = (key, doseTxt, forma) => {
    const e = G('MEDS_BY_KEY').get(key);
    const a = escolher(key, doseTxt, forma);
    G('medications').push({ id: G('medications').length + 1, key, dci: e.dci, comp: e.comp,
      nome: a[0], forma: a[1], doseTxt: a[2], emb: a[3], pvp: a[4], pu: a[5],
      jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' });
  };
  add('sinvastatina', '20 mg');
  add('diazepam', '5 mg');
  const opts = { dup: true, inter: true, price: true, combo: true, stopp: true };

  // < 65 anos
  win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts));
  win.runAnalysis(false, opts);
  const tabs = () => [...document.querySelectorAll('#resultsContent button')].map(b => b.textContent.trim());
  const document_ = doc;
  const abas = [...document_.querySelectorAll('#resultsContent button')].map(b => b.textContent.trim());
  t('sem separador STOPP/START abaixo dos 65', !abas.some(x => /STOPP/i.test(x)));
  t('sem texto "não aplicados"', !/não foi aplicada/.test(document_.getElementById('resultsContent').textContent));

  // >= 65 anos
  win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts));
  win.runAnalysis(true, opts);
  const abas65 = [...document_.querySelectorAll('#resultsContent button')].map(b => b.textContent.trim());
  t('com separador STOPP/START aos 65+', abas65.some(x => /STOPP/i.test(x)));
  t('sem "Sem equivalências aplicáveis" no resultado',
    !/Sem equivalências aplicáveis/.test(document_.getElementById('resultsContent').textContent));

  // STOPP C8 (TVP, 6 meses) e C9 (embolia pulmonar, 12 meses): não se pergunta qual foi, por isso só avisa depois das 52 semanas
  const stopp = (chaves, dx, duracoes) => {
    SET('medications', '[]'); chaves.forEach((k) => add(k, null, k === 'etanercept' ? /injetável/i : 'oral'));
    SET('clinicalData', JSON.stringify({ idade: 80, dx, duracoes }));
    const itens = []; w15(itens, new Set(G('medications').flatMap((m) => m.comp)), () => []);
    return itens.filter((i) => i.cat === 'stopp');
  };
  const w15 = win.runClinicalStoppStart;
  const c89 = (duracoes) => stopp(['varfarina'], { tevProvocadoResolvido: true }, duracoes).filter((i) => /STOPP C8\/C9/.test(i.title));
  const PRAZOS = 'com o fator provocador já resolvido. Depois de um 1.º episódio de trombose venosa profunda, rever aos 6 meses. Depois de uma embolia pulmonar, aos 12 meses.';
  t('STOPP C8/C9: 30 e 52 semanas não avisam', !c89({ varfarina: 30 }).length && !c89({ varfarina: 52 }).length);
  t('STOPP C8/C9: 60 semanas avisa, com os dois prazos', c89({ varfarina: 60 }).length === 1 && c89({ varfarina: 60 })[0].text.endsWith(' há 60 semanas, ' + PRAZOS));
  t('STOPP C8/C9: sem data de início avisa, sem inventar semanas', c89({}).length === 1 && c89({})[0].text.endsWith(PRAZOS) && !/semanas/.test(c89({})[0].text));
  const h14 = (...extra) => stopp(['prednisolona', ...extra], { ar: true }, { prednisolona: 20 }).filter((i) => /(START H1|STOPP H4) /.test(i.title)).length;
  t('START H1 e STOPP H4: sem modificador da doença avisam; com metotrexato, leflunomida ou etanercept não', h14() === 2 && !h14('metotrexato') && !h14('leflunomida') && !h14('etanercept'));
  t('STOPP C8/C9: sem episódio provocado não avisa', !stopp(['varfarina'], {}, { varfarina: 60 }).some((i) => /C8/.test(i.title)));

  // códigos START da versão 3: cada regra com o código certo
  const start = stopp(['tramadol'], { osteoporose: true, dorNeuropatica: true }, {}).map((i) => i.title).filter((x) => /^START [HK]/.test(x)).sort();
  t('START: H3 vitamina D, H4 antirreabsortivo, K2 laxante com opioide, K3 lidocaína', start.length === 4 && /^START H3 — Vitamina D/.test(start[0])
    && /^START H4 — Terapêutica anti-reabsortiva/.test(start[1]) && /^START K2 — Laxante/.test(start[2]) && /^START K3 — Lidocaína/.test(start[3]));
  {
    // os números escritos no «Sobre» contam-se no código: se uma regra entrar ou sair, isto falha
    const cod = (txt) => txt.split('/').flatMap((p) => { const [, l, a, , b] = /^([A-M])(\d+)(–[A-M]?(\d+))?$/.exec(p); return Array.from({ length: (b || a) - a + 1 }, (_, i) => l + (+a + i)); });
    const unicos = (re) => new Set([...html.matchAll(re)].flatMap((m) => cod(m[1])));
    const st = unicos(/(?:START |\bstart\(')([A-L]\d+(?:[/–][A-L]?\d+)*)(?=',| —)/g);
    const sp = new Set([...unicos(/['"`]STOPP ([A-M]\d+(?:[/–][A-M]?\d+)*)(?= —| \/ START)/g), ...unicos(/^\s*\['[^']+', \d+, '(E\d+)'/gm), 'A3']);   // o A3 é o separador Duplicados
    t('Sobre: 133 STOPP e 57 START, contados no código, com o H5 e o K1', sp.size === 133 && st.size === 57 && st.has('H5') && st.has('K1'));
  }
  SET('clinicalData', 'null');
}

secao('16. Painel de equivalências');
{
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: false, inter: false, price: true, combo: false, stopp: false };
  const add = (key, doseTxt) => {
    const e = G('MEDS_BY_KEY').get(key);
    const a = escolher(key, doseTxt);
    G('medications').push({ id: G('medications').length + 1, key, dci: e.dci, comp: e.comp,
      nome: a[0], forma: a[1], doseTxt: a[2], emb: a[3], pvp: a[4], pu: a[5],
      jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' });
  };

  // (a) guia sem fármacos das classes abrangidas -> cartão "Sem fármacos abrangidos"
  SET('medications', '[]');
  add('paracetamol');
  win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts));
  win.runAnalysis(true, opts);
  t('sem fármacos abrangidos mostra o cartão certo', /Sem fármacos abrangidos/.test(rc.textContent));

  // (b) guia com estatina -> nunca mostra "Sem fármacos abrangidos"
  SET('medications', '[]');
  add('sinvastatina', '20 mg');
  win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts));
  win.runAnalysis(true, opts);
  t('estatina não é dada como não abrangida', !/Sem fármacos abrangidos/.test(rc.textContent));
  t('estatina não gera "Sem equivalências aplicáveis"', !/Sem equivalências aplicáveis/.test(rc.textContent));
}

secao('16b. Lista vinda da PEM: nomes com «de», associações e tomas');
{
  const item = (txt) => win.eval(`buildPendingItem(${JSON.stringify(txt)})`);
  const dose = (p) => p.entry && p.apresIdx != null ? p.entry.apres[p.apresIdx][2] : null;
  const a = item('Furoato de fluticasona + Vilanterol 92 µg + 22 µg 1 inalação / dia');
  t('«Furoato de fluticasona + Vilanterol» reconhecido', a.key === 'furoato de fluticasona + vilanterol');
  t('associação com as duas doses (92 µg + 22 µg)', dose(a) === '92 µg + 22 µg');
  t('«1 inalação / dia» dá uma toma', Object.keys(a.slots).length === 1 && a.freq === 1);
  const b = item('Furoato de fluticasona 27.5 µg/dose 1 Puff, Diariamente');
  t('«Furoato de fluticasona» (sem associação) reconhecido', b.key === 'furoato de fluticasona' && dose(b) === '27.5 µg/dose');
  const c = item('Amoxicilina + Ácido clavulânico 875 mg + 125 mg 2x');
  t('amoxicilina + clavulânico 875 + 125', c.key === 'amoxicilina + acido clavulanico' && dose(c) === '875 mg + 125 mg');
  const d = item('Vortioxetina 15 mg 1 comprimido, diário, 1 cp dia');
  t('continua a reconhecer o que já reconhecia', d.key === 'vortioxetina' && dose(d) === '15 mg');
  t('nome comercial continua a filtrar pela marca', item('Brufen 400 mg 3x').brandFilter === 'brufen');
  t('nome comprido não apanha só o início de outra palavra', win.eval('matchMedPrefix("Amlodipinas 5 mg")') === null);
}

secao('16b2. Lista escrita à mão ou colada: vírgulas da PEM, doses sem unidade, associações e tomas');
{
  const ler = (txt) => win.eval(`splitMedList(${JSON.stringify(txt)}).flatMap(buildPendingItems)`);
  const dose = (p) => p.entry && p.apresIdx != null ? p.entry.apres[p.apresIdx][2] : null;
  const tomas = (p) => Object.keys(p.slots).sort().map((k) => k + ':' + p.slots[k]).join(' ');
  const um = (txt) => { const r = ler(txt); return r.length === 1 ? r[0] : { key: 'itens=' + r.length, slots: {} }; };
  // linhas à maneira da PEM: as vírgulas ficam dentro do mesmo fármaco
  let p = um(' - Metformina, 1000 mg, 1 comprimido ao almoço');
  t('linha da PEM com vírgulas é um só fármaco', p.key === 'metformina' && dose(p) === '1000 mg' && tomas(p) === 'almoco:1');
  p = um(' - Empagliflozina + Metformina, 12.5 mg + 850 mg, 1 comprimido ao pequeno-almoço e jantar');
  t('associação da PEM com as duas doses e duas tomas', p.key === 'empagliflozina + metformina' && dose(p) === '12.5 mg + 850 mg' && tomas(p) === 'jantar:1 peqAlmoco:1');
  p = um('Brinzolamida, [Azopt], 10 mg/ml, 1 gota em cada olho, duas vezes por dia');
  t('colírio: dose por ml, 2x/dia e «em cada olho» nas notas', p.key === 'brinzolamida' && dose(p) === '10 mg/ml' && p.freq === 2 && p.notes === 'em cada olho');
  p = um('Colecalciferol, [Egostar], 22400 U.I., 1 comp por mês, após o almoço, a cada mês');
  t('mensal: dose em U.I., toma ao almoço e marcado como mensal (sem repetir nas notas)', dose(p) === '22400 U.I.' && tomas(p) === 'almoco:1' && p.periodo === 'mensal' && p.notes === '');
  p = um('Estriol, [Ovestin], 1 mg/g, 1x por semana');
  t('«1x por semana» não é lido como diário', dose(p) === '1 mg/g' && p.periodo === 'semanal' && p.notes === '' && p.suggested && p.freq === null);
  p = um('Pantoprazol, 40 mg, 1cp em jj');
  t('«jj» é jejum', tomas(p) === 'jejum:1' && dose(p) === '40 mg');
  p = um(' - Carmelose, [Celluvisc], 4 mg/0.4 ml - de manhã e à noite');
  t('dose «4 mg/0.4 ml» e tomas depois do hífen', p.key === 'carmelose' && dose(p) === '4 mg/0.4 ml' && tomas(p) === 'deitar:1 peqAlmoco:1');
  // vários fármacos na mesma linha continuam a separar-se
  let r = ler('indapamida 1,5 , irbersatan 150mg, atorvastatina 10mg, ADT 10mg, desloratadina 5mg - Cloreto 20 T mg');
  t('lista corrida: seis fármacos', r.length === 6 && r.map((x) => x.key).join('|') === 'indapamida|irbesartan|atorvastatina|amitriptilina|desloratadina|cloreto de trospio');
  t('«indapamida 1,5» → 1.5 mg (dose sem unidade)', dose(r[0]) === '1.5 mg');
  t('«Cloreto 20 T mg» → cloreto de tróspio 20 mg, e não outro cloreto', r[5].key === 'cloreto de trospio' && dose(r[5]) === '20 mg');
  t('«cloreto» sozinho não escolhe um cloreto ao acaso', win.eval('matchMedPrefix("Cloreto 600 mg")') === null && win.eval('matchMedName("cloreto")') === null);
  t('«Vitamina B12» não é lida como vitamina C', um('Vitamina B12 1 mg').key === 'cianocobalamina');
  // dose e quantidade sem unidade
  p = um('- AAS 100');
  t('«AAS 100» → 100 mg', p.key === 'acido acetilsalicilico' && dose(p) === '100 mg');
  p = um('- sinvastatina 20 - 1 depois jantar');
  t('«sinvastatina 20 - 1 depois jantar»', p.key === 'sinvastatina' && dose(p) === '20 mg' && tomas(p) === 'jantar:1');
  p = um('VIt D 22.400/mês');
  t('«Vit D 22.400/mês»', p.key === 'colecalciferol' && dose(p) === '22400 U.I.' && p.periodo === 'mensal' && p.notes === '');
  p = um('Levotiroxina 75 jj');
  t('«Levotiroxina 75» → 0.075 mg (microgramas)', dose(p) === '0.075 mg' && tomas(p) === 'jejum:1');
  p = um('sinvastatina 15 ao jantar');
  t('número que não é dose comercializada não inventa dose', p.key === 'sinvastatina' && dose(p) === null);
  // associações escritas fármaco a fármaco, por qualquer ordem
  p = um('Perindopril 10mg + Amlodipina 5mg + Indapamida 2,5mg deitar');
  t('associação tripla com as doses no meio (ordem diferente da base)', p.key === 'perindopril + indapamida + amlodipina' && dose(p) === '10 mg + 2.5 mg + 5 mg' && tomas(p) === 'deitar:1');
  p = um(' - Perindopril 10mg + Amlodipina 5mg  + Atorvastatina 20mg. ao jantar');
  t('perindopril + amlodipina + atorvastatina', p.key === 'atorvastatina + perindopril + amlodipina' && dose(p) === '20 mg + 10 mg + 5 mg');
  p = um('Timolol + Dorzolamida, 5 mg/ml + 20 mg/ml');
  t('associação com doses por ml', p.key === 'timolol + dorzolamida' && dose(p) === '5 mg/ml + 20 mg/ml');
  r = ler('AAS 100 + clopidogrel 75 ao almoço');
  t('sem associação comercializada: dois fármacos, com a mesma toma', r.length === 2 && r[0].key === 'acido acetilsalicilico' && r[1].key === 'clopidogrel' && tomas(r[0]) === 'almoco:1' && tomas(r[1]) === 'almoco:1');
  // posologia
  p = um('Furosemida 40mg meio cp dias alternados');
  t('«meio cp dias alternados»', dose(p) === '40 mg' && tomas(p) === 'peqAlmoco:0.5' && p.periodo === 'alternados' && p.notes === '' && p.suggested);
  p = um('- Ácido acetilsalicílico, 150 mg - 1 por dia');
  t('«1 por dia»', dose(p) === '150 mg' && p.freq === 1 && tomas(p) === 'peqAlmoco:1');
  t('«1+0+1» e «1-0-1»', tomas(um('Metformina 1000 mg 1+0+1')) === 'jantar:1 peqAlmoco:1' && tomas(um('Metformina 1000 mg 1-0-1')) === 'jantar:1 peqAlmoco:1');
  p = um('Perindopril + Indapamida + Amlodipina 10 + 2,5 + 10 ao jantar');
  t('doses de associação sem unidade não são um esquema de tomas', dose(p) === '10 mg + 2.5 mg + 10 mg' && tomas(p) === 'jantar:1');
  t('«Paracetamol 1g, SOS» é um só fármaco', tomas(um('Paracetamol 1g, SOS')) === 'sos:1');
  r = ler('Losartan 50 mg, Amlodipina 5 mg; Bisoprolol 2,5mg');
  t('fármacos separados por vírgula e ponto e vírgula', r.length === 3 && r.every((x) => x.entry && x.apresIdx != null));
  r = ler('xpto 10 mg ao jantar, sinvastatina 20');
  t('o que não é reconhecido continua a aparecer para corrigir', r.length === 2 && !r[0].entry && r[1].key === 'sinvastatina');
  // marcas: nunca outro fármaco em silêncio
  const chave = (txt) => um(txt).key;
  t('«rennie» é o carbonato de cálcio, não o Renidur', chave('rennie') === 'carbonato de calcio + carbonato de magnesio' && um('rennie').brandFilter === 'rennie');
  t('«Levodopa 250 mg» não abre a Levodonna', chave('Levodopa 250 mg') === null);
  t('nome só parecido (marca fora da base) fica «sugerido»', um('Lisopress').suggested === true && um('irbersatan 150mg ao jantar').suggested === true);
  t('nome certo, dose e hora certas não ficam «sugerido»', !um('irbesartan 150 mg ao jantar').suggested && !um('Aspirina 100 mg ao jantar').suggested);
  t('marca que serve vários: o produto com esse nome', chave('Aero-OM') === 'simeticone' && chave('Canesten') === 'clotrimazol' && chave('Neo-Sinefrina') === 'fenilefrina' && chave('Cetix') === 'cetirizina' && chave('Dolostop') === 'paracetamol' && chave('Humalog') === 'insulina lispro (soluvel)');
  t('marca que serve vários: vale a palavra a seguir', chave('Humalog Mix 25') === 'insulina lispro (soluvel + protamina)' && chave('Aero-OM Laxante') === 'bisacodilo' && chave('Telfast spray') === 'triamcinolona');
  t('marca que serve vários: vale a dose, para confirmar', chave('Neo-Sinefrina 50 µg/dose') === 'beclometasona' && um('Neo-Sinefrina 50 µg/dose').suggested && chave('Metamizol 575 mg') === 'metamizol magnesico' && chave('Telfast 120mg') === 'fexofenadina');
  t('marca que serve vários, sem mais nada: não reconhecido', ['Vicks', 'Humulin', 'Mebocaína', 'Telfast'].every((x) => chave(x) === null));
  {
    // com o «Metamizol Magnésico Tolife» na base, «Metamizol» é lido como o magnésico (também há o sódico)
    win.eval(`MEDS_BY_KEY.get('metamizol magnesico').apres.push(['Metamizol Magnésico Ensaio','Cápsula','575 mg','60 unidade(s)',5.77,3.64,0.29]); LIST_NAME_INDEX=null`);
    t('genérico com o nome completo do sal: «Metamizol» sozinho continua não reconhecido', chave('Metamizol') === null && chave('Metamizol 575 mg') === 'metamizol magnesico' && um('Metamizol 575 mg').suggested && chave('Metamizol magnésico 575 mg') === 'metamizol magnesico');
    win.eval(`MEDS_BY_KEY.get('metamizol magnesico').apres.pop(); LIST_NAME_INDEX=null`);
  }
  t('marca igual com e sem hidroclorotiazida: a simples, para confirmar', chave('Blopress') === 'candesartan' && um('Blopress ao jantar').suggested && chave('Blopress 16 mg + 12,5 mg') === 'candesartan + hidroclorotiazida');
  {
    const foto = (txt) => win.eval(`scanTextForMeds(${JSON.stringify(txt)})`).map((x) => x.key).join('|');
    t('foto: a substância escrita na caixa desfaz a dúvida da marca', foto('Canesten\nClotrimazol\n10 mg/g') === 'clotrimazol' && foto('Neo-Sinefrina\nBeclometasona') === 'beclometasona' && foto('Aero-OM\nSimeticone 105 mg/ml') === 'simeticone');
    t('foto: marca que serve vários, sem mais nada, não escolhe', foto('Vicks') === '');
  }
  // na dúvida, nunca calado: «fármaco | dose | ?» com «?» quando é «sugerido»; «-» sem dose; «NR» não reconhecido
  {
    const mostra = `(p)=>p.entry ? p.key+' | '+(p.apresIdx!=null ? p.entry.apres[p.apresIdx][2] : '-')+(p.suggested?' | ?':'') : 'NR'`;
    const lista = (txt) => win.eval(`splitMedList(${JSON.stringify(txt)}).flatMap(buildPendingItems).map(${mostra}).join(' ## ')`);
    const foto = (txt) => win.eval(`scanTextForMeds(${JSON.stringify(txt)}).map(${mostra}).join(' ## ')`);
    const confere = (ler, casos) => casos.forEach(([txt, certo]) => { const r = ler(txt); t(`«${txt.replace(/\n/g, ' / ')}» → ${certo}` + (r === certo ? '' : `  (deu: ${r})`), r === certo); });
    const HCT = 'losartan + hidroclorotiazida | 50 mg + 12.5 mg | ?', BLO = 'candesartan + hidroclorotiazida | 16 mg + 12.5 mg | ?';
    const MIX = 'insulina lispro (soluvel + protamina) | - | ?', BEC = 'beclometasona | 50 µg/dose | ?', BUD = 'budesonida | 64 µg/dose | ?';
    confere(lista, [
      // duas doses e um fármaco de uma só substância
      ['Losartan 50 mg/12,5 mg', HCT], ['Losartan 50/12,5', HCT], ['Losartan HCTZ 50/12,5', HCT],
      ['Enalapril 20 + 12,5', 'enalapril + hidroclorotiazida | 20 mg + 12.5 mg | ?'],
      ['Perindopril 5 mg/1,25 mg', 'perindopril + indapamida | 5 mg + 1.25 mg | ?'],
      ['Metformina 1000 mg/50 mg', 'metformina | - | ?'], ['Vareniclina 0,5/1', 'vareniclina | - | ?'],
      ['Blopress 16 + 12,5', BLO], ['Blopress 16 12,5', 'candesartan | - | ?'], ['Blopress 16/12,5', BLO], ['Blopress comp 16', 'candesartan | - | ?'],
      // não são duas doses
      ['Fluticasona 50 µg/dose', 'fluticasona | 50 µg/dose'], ['Timolol 5 mg/ml', 'timolol | 5 mg/ml'], ['Blopress 16 mg', 'candesartan | 16 mg'],
      ['Furosemida 40 mg 1/2 ao almoço', 'furosemida | 40 mg'], ['Prednisolona 20 mg 5 dias', 'prednisolona | 20 mg'], ['Aspegic 100 100 mg', 'acetilsalicilato de lisina | - | ?'],
      ['Cosyrel 5/5', 'bisoprolol + perindopril | 5 mg + 5 mg'], ['Travoprost 40 mcg/ml', 'travoprost | 0.04 mg/ml'],
      // dose que não existe
      ['Olmetec 20 mg', 'olmesartan medoxomilo | - | ?'], ['Fentanilo 200 µg/h', 'fentanilo | - | ?'], ['Estradiol 1 mg', 'estradiol | - | ?'],
      // «plus», «R», outro fármaco a seguir
      ['Micardis Plus 80 mg + 12,5 mg', 'telmisartan + hidroclorotiazida | 80 mg + 12.5 mg'], ['Diplexil R 500', 'valproato semisodico | 500 mg'],
      ['Losartan plus 50 mg', 'losartan | - | ?'], ['Losartan HCTZ 50 mg', 'losartan | - | ?'], ['Concor Plus', 'bisoprolol + hidroclorotiazida | 10 mg + 25 mg | ?'], ['Concor 10 mg', 'bisoprolol | 10 mg'],
      ['Depo-Medrol lidocaína', 'metilprednisolona + lidocaina | 40 mg/ml + 10 mg/ml | ?'],
      // «A + B»: nenhuma parte desaparece
      ['Paracetamol 1 g + Telfast', 'paracetamol | 1000 mg | ? ## NR'], ['Sinvastatina 20 mg + Metamizol', 'sinvastatina | 20 mg | ? ## NR'],
      ['Losartan 50 + xptol', 'losartan | 50 mg | ? ## NR'], ['Telfast 120mg + paracetamol 1g', 'fexofenadina | 120 mg | ? ## paracetamol | 1000 mg'],
      ['Amoxicilina + clavulânico 875/125', 'amoxicilina + acido clavulanico | 875 mg + 125 mg'],
      ['Insulina humana (solúvel + isofânica) 100 U.I./ml (30% + 70%)', 'insulina humana (soluvel + isofanica) | 100 U.I./ml (30% + 70%)'],
      // Humalog: Mix, 25 ou 50 em qualquer sítio
      ['Humalog KwikPen Mix 25', MIX], ['Humalog 25', MIX], ['Humalog 50 KwikPen', MIX], ['Humalog 100 U/ml', 'insulina lispro (soluvel) | 100 U/ml'],
      // marca com palavras no meio, sem hífen ou sem «/dose»
      ['Neo-Sinefrina 50 mcg', BEC], ['Neo-Sinefrina spray nasal 50 µg/dose', BEC], ['Cetix 64 mcg', BUD], ['Cetix nasal', BUD], ['Aero OM', 'simeticone | -'],
      // começo de nome
      ['Vitamina B1 300 mg', 'NR'], ['Vitamina B1', 'NR'], ['Sulfadiazina', 'sulfadiazina prata | 10 mg/g | ?'], ['vista', 'toxina botulinica a | - | ?'],
      ['Calcium D Sandoz', 'carbonato de calcio + colecalciferol | 1500 mg + 400 U.I. | ?'],
      // olmesartan: só com uma dose certa e mais nada
      ['Olmesartan 20 mg', 'olmesartan medoxomilo | 20 mg'], ['Olmesartan', 'NR'], ['Olmesartan 15 mg', 'NR'], ['Olmesartan Plus 20 mg', 'NR'], ['Olmesartan amlodipina 20 mg', 'NR'],
      ['Olmesartan HCT 20 mg', 'olmesartan medoxomilo + hidroclorotiazida | - | ?'], ['Olmesartan 20 + 12,5', 'olmesartan medoxomilo + hidroclorotiazida | 20 mg + 12.5 mg | ?'],
    ]);
    t('«7 dias» vai para as notas e não é a quantidade', um('Amoxicilina 1 g 12/12h 7 dias').notes === '7 dias' && tomas(um('Amoxicilina 1 g 12/12h 7 dias')) === 'jantar:1 peqAlmoco:1');
    // insulinas: as unidades são o que se toma (tomas e notas), nunca a concentração
    const ins = (txt) => ler(txt).map((x) => `${x.key} | ${dose(x) || '-'} | ${tomas(x) || '-'} | ${x.notes || '-'}${x.suggested ? ' | ?' : ''}`).join(' ## ');
    const GLA = 'insulina glargina | 100 U/ml', ASP = 'insulina aspartico (soluvel) | 100 U/ml';
    confere(ins, [
      ['Lantus 20 UI ao deitar', GLA + ' | deitar:20 | 20 UI ao deitar | ?'], ['Lantus 20 unidades ao deitar', GLA + ' | deitar:20 | 20 UI ao deitar | ?'],
      ['Lantus ao deitar 20 U.I.', GLA + ' | deitar:20 | 20 UI ao deitar | ?'], ['Lantus 20 UI', GLA + ' | - | 20 UI | ?'],
      ['Toujeo 20 UI ao deitar', 'insulina glargina | 300 U/ml | deitar:20 | 20 UI ao deitar | ?'],
      ['NovoMix 30 20 UI ao jantar', 'insulina aspartico (soluvel + protamina) | 100 U/ml (30% + 70%) | jantar:20 | 20 UI ao jantar | ?'],
      // mais do que uma concentração: vazia
      ['Insulina glargina 20 UI ao deitar', 'insulina glargina | - | deitar:20 | 20 UI ao deitar | ?'],
      ['Humalog 25 UI ao almoço', 'insulina lispro (soluvel) | - | almoco:25 | 25 UI ao almoço | ?'],
      ['Humalog Mix 25 10 UI ao jantar', 'insulina lispro (soluvel + protamina) | - | jantar:10 | 10 UI ao jantar | ?'],
      ['Tresiba 10 UI ao deitar', 'insulina degludec | - | deitar:10 | 10 UI ao deitar | ?'], ['Insulina degludec 10 UI ao deitar', 'insulina degludec | - | deitar:10 | 10 UI ao deitar | ?'],
      // pode ser a concentração; concentração escrita; colecalciferol não é insulina
      ['Lantus 100 UI ao deitar', 'insulina glargina | - | - | 100 UI ao deitar | ?'], ['Humalog 200 U/ml 10 UI ao jantar', 'insulina lispro (soluvel) | 200 U/ml | jantar:10 | 10 UI ao jantar'],
      ['Colecalciferol 22400 UI ao almoço', 'colecalciferol | 22400 U.I. | almoco:1 | -'],
      // mais do que uma quantidade: as tomas ficam por preencher; as unidades de uma não passam para a outra
      ['Levemir 20 UI de manhã e 10 UI ao deitar', 'insulina detemir | 100 U/ml | - | 20 UI de manhã e 10 UI ao deitar | ?'],
      ['Lantus 20 UI + Novorapid 8 UI ao almoço', GLA + ' | - | 20 UI | ? ## ' + ASP + ' | almoco:8 | 8 UI ao almoço | ?'],
    ]);
    // tomas e frequências: cada linha dá «fármaco | dose | tomas | frequência | nota | ?»
    const tudo = (txt) => ler(txt).map((x) => `${x.key || 'NR'} | ${dose(x) || '-'} | ${tomas(x) || '-'} | ${x.periodo || 'diaria'} | ${x.notes || '-'}${x.suggested ? ' | ?' : ''}`).join(' ## ');
    confere(tudo, [
      ["Metotrexato 2,5 mg 4 cp 1x semana ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | -"],
      ["Metotrexato 2,5 mg 4 cp 1x/sem ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | -"],
      ["Metotrexato 2,5 mg 4 cp 1 vez na semana ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | -"],
      ["Metotrexato 2,5 mg 4 cp semana ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | -"],
      ["Metotrexato 2,5 mg 4 cp ao domingo", "metotrexato | 2.5 mg | peqAlmoco:4 | semanal | ao domingo | ?"],
      ["Metotrexato 2,5 mg 4 cp à segunda-feira ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | à segunda-feira | ?"],
      ["Metotrexato 2,5 mg 4 cp sábados ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | ao sábado | ?"],
      ["Metotrexato 2,5 mg 4 cp ao almoço 7/7 dias", "metotrexato | 2.5 mg | almoco:4 | semanal | - | ?"],
      ["Metotrexato 2,5 mg 4 cp ao almoço de 7 em 7 dias", "metotrexato | 2.5 mg | almoco:4 | semanal | - | ?"],
      ["Ácido alendrónico 70 mg 1x semana jejum", "acido alendronico | 70 mg | jejum:1 | semanal | -"],
      ["Ácido alendrónico 70 mg ao domingo", "acido alendronico | 70 mg | jejum:1 | semanal | ao domingo | ?"],
      ["Risedronato 35 1x semana jejum", "risedronato de sodio | 35 mg | jejum:1 | semanal | -"],
      ["Ibandronato 150 1x mês jejum", "acido ibandronico | 150 mg | jejum:1 | mensal | -"],
      ["Ibandronato 150 30/30 d jejum", "acido ibandronico | 150 mg | jejum:1 | mensal | - | ?"],
      ["Buprenorfina 35 mcg/h 2x semana de manhã", "buprenorfina | 35 µg/h | peqAlmoco:1 | bissemanal | -"],
      ["Ácido fólico 5 mg 2ª feira ao almoço", "acido folico | 5 mg | almoco:1 | semanal | à segunda-feira | ?"],
      ["Ácido fólico 5 mg 2ª e 5ª feira ao almoço", "acido folico | 5 mg | almoco:1 | bissemanal | à segunda-feira e à quinta-feira | ?"],
      ["Levotiroxina 100 2ª a 6ª em jejum", "levotiroxina sodica | 0.1 mg | - | diaria | 2ª a 6ª em jejum | ?"],
      ["Levotiroxina 100 segunda a sexta em jejum", "levotiroxina sodica | 0.1 mg | - | diaria | segunda a sexta em jejum | ?"],
      ["Varfarina 5 mg seg, qua e sex ao jantar", "varfarina | 5 mg | - | diaria | seg, qua e sex ao jantar | ?"],
      ["Azitromicina 500 mg 3x semana", "azitromicina | 500 mg | - | diaria | 3x semana | ?"],
      ["Amiodarona 200 de manhã 5 dias/semana", "amiodarona | 200 mg | - | diaria | de manhã 5 dias/semana | ?"],
      ["Furosemida 40 de manhã, exceto domingos", "furosemida | 40 mg | - | diaria | de manhã, exceto domingos | ?"],
      ["Vitamina D 22400 15/15 dias", "colecalciferol | 22400 U.I. | - | diaria | 15/15 dias | ?"],
      ["Vitamina D 22400 6/6 meses", "colecalciferol | 22400 U.I. | peqAlmoco:1 | semestral | - | ?"],
      ["Furosemida 40 3/3 dias de manhã", "furosemida | 40 mg | peqAlmoco:1 | tresdias | - | ?"],
      // de 3 em 3 dias e de 6 em 6 meses (30/12/2026); os outros intervalos e o que se contradiz continuam sem tomas
      ["Fentanilo 25 mcg/h 1 adesivo de 3 em 3 dias ao deitar", "fentanilo | 25 µg/h | deitar:1 | tresdias | - | ?"],
      ["Fentanilo 25 mcg/h adesivo 3/3 dias", "fentanilo | 25 µg/h | peqAlmoco:1 | tresdias | - | ?"],
      ["Fentanilo 25 mcg/h adesivo 72/72h", "fentanilo | 25 µg/h | peqAlmoco:1 | tresdias | - | ?"],
      ["Denosumab 60 mg/1 ml de 6 em 6 meses ao almoço", "denosumab | 60 mg/1 ml | almoco:1 | semestral | - | ?"],
      ["Denosumab, 60 mg/1 ml, semestral", "denosumab | 60 mg/1 ml | peqAlmoco:1 | semestral | - | ?"],
      ["Vitamina D 22400 semestralmente ao almoço", "colecalciferol | 22400 U.I. | almoco:1 | semestral | -"],
      ["Denosumab 60 mg/1 ml 1x por semestre ao almoço", "denosumab | 60 mg/1 ml | almoco:1 | semestral | -"],
      ["Denosumab 60 mg/1 ml 2x por semestre", "denosumab | 60 mg/1 ml | - | diaria | 2x por semestre | ?"],
      ["Furosemida 40 4/4 dias de manhã", "furosemida | 40 mg | - | diaria | 4/4 dias de manhã | ?"],
      ["Vitamina D 22400 3/3 meses", "colecalciferol | 22400 U.I. | - | diaria | 3/3 meses | ?"],
      ["Vitamina D 22400 mensal 6/6 meses", "colecalciferol | 22400 U.I. | - | semestral | mensal 6/6 meses | ?"],
      ["Paracetamol 1000 mg 6/6 h durante 3 dias", "paracetamol | 1000 mg | almoco:1 deitar:1 lanche:1 peqAlmoco:1 | diaria | durante 3 dias | ?"],
      ["Prednisolona 5 mg 1 cp em dias alternados de manhã", "prednisolona | 5 mg | peqAlmoco:1 | alternados | -"],
      ["Trazodona 150 2/3 cp deitar", "trazodona | 150 mg | deitar:0.67 | diaria | 2/3 por toma"],
      ["Trazodona 150 1/3 cp deitar", "trazodona | 150 mg | deitar:0.33 | diaria | 1/3 por toma"],
      ["Trazodona 150 5/7 cp deitar", "trazodona | - | - | diaria | - | ?"],
      ["Sintrom 4 mg 3/4 ao jantar", "acenocumarol | 4 mg | jantar:0.75 | diaria | -"],
      ["Sintrom 4 1/4", "acenocumarol | 4 mg | - | diaria | 1/4 por toma"],
      ["Digoxina 0,25 1/4 de manhã", "digoxina | 0.25 mg | peqAlmoco:0.25 | diaria | -"],
      ["Lorazepam 2,5 1/4", "lorazepam | 2.5 mg | - | diaria | 1/4 por toma"],
      ["Carvedilol 25 meio de manhã e meio à noite", "carvedilol | 25 mg | deitar:0.5 peqAlmoco:0.5 | diaria | -"],
      ["Lisinopril 20 metade de manhã", "lisinopril | 20 mg | peqAlmoco:0.5 | diaria | -"],
      ["Valsartan 80/12,5 de manhã", "valsartan + hidroclorotiazida | 80 mg + 12.5 mg | peqAlmoco:1 | diaria | - | ?"],
      ["Amlodipina 10 desde 3/4 de manhã", "amlodipina | 10 mg | - | diaria | - | ?"],
      ["Lasix 40 2 cp manhã e 1 almoço", "furosemida | 40 mg | almoco:1 peqAlmoco:2 | diaria | -"],
      ["Metformina 1000 mg meio cp almoço e 1 cp jantar", "metformina | 1000 mg | almoco:0.5 jantar:1 | diaria | -"],
      ["Furosemida 40 1 cp e meio de manhã", "furosemida | 40 mg | peqAlmoco:1.5 | diaria | -"],
      ["Furosemida 40 1+1/2 de manhã", "furosemida | 40 mg | peqAlmoco:1.5 | diaria | -"],
      ["Furosemida 40 1 e 1/2 cp de manhã", "furosemida | 40 mg | peqAlmoco:1.5 | diaria | -"],
      ["Furosemida 40 1 a 2 cp de manhã", "furosemida | 40 mg | - | diaria | 1 a 2 cp de manhã | ?"],
      ["Furosemida 40 de manhã 2 ao almoço", "furosemida | 40 mg | - | diaria | de manhã 2 ao almoço | ?"],
      ["Furosemida 40 2/3x dia", "furosemida | 40 mg | - | diaria | 2/3x dia | ?"],
      ["Glimepirida 2 mg 2 ao almoço", "glimepirida | 2 mg | almoco:2 | diaria | -"],
      ["Metformina 1000 3x/dia almoço e jantar", "metformina | 1000 mg | - | diaria | 3x/dia almoço e jantar | ?"],
      ["Bisoprolol 5 -> 2,5 de manhã", "bisoprolol | - | peqAlmoco:1 | diaria | - | ?"],
      ["Bisoprolol 5 → 2,5 de manhã", "bisoprolol | - | peqAlmoco:1 | diaria | - | ?"],
      ["Bisoprolol 5 passa a 2,5", "bisoprolol | - | - | diaria | - | ?"],
      ["Ramipril 5 (antes 2,5) de manhã", "ramipril | - | peqAlmoco:1 | diaria | - | ?"],
      ["Amlodipina 10 (antes 5)", "amlodipina | - | - | diaria | - | ?"],
      ["Ramipril 5 mg reduzir para 2,5 mg", "ramipril | - | - | diaria | - | ?"],
      ["Bisoprolol 2,5 (suspendeu bisoprolol 5)", "bisoprolol | - | - | diaria | - | ?"],
      ["Lantus 20 ao deitar", "insulina glargina | - | - | diaria | 20 ao deitar | ?"],
      ["Lantus ao deitar", "insulina glargina | 100 U/ml | - | diaria | ao deitar | ?"],
      ["Lantus 1x/dia", "insulina glargina | 100 U/ml | - | diaria | 1x/dia | ?"],
      ["NovoMix 30 2x/dia", "insulina aspartico (soluvel + protamina) | 100 U/ml (30% + 70%) | - | diaria | 2x/dia | ?"],
      ["Actrapid SOS", "insulina humana (soluvel) | 100 U.I./ml | - | diaria | SOS | ?"],
      ["Lantus 0,2 UI/kg/dia", "insulina glargina | - | - | diaria | 0,2 UI/kg/dia | ?"],
      ["Zolpidem 10 ao deitar SOS", "zolpidem | 10 mg | sos:1 | diaria | ao deitar | ?"],
      ["Furosemida 40 ao almoço e 1 cp SOS", "furosemida | 40 mg | - | diaria | ao almoço e 1 cp SOS | ?"],
      ["Paracetamol 1 g 8/8h SOS", "paracetamol | 1000 mg | sos:1 | diaria | de 8 em 8 horas"],
      ["Symbicort 2 inal", "budesonida + formoterol | - | - | diaria | 2 por toma"],
      ["Symbicort 160/4,5 2 inal 12/12h", "budesonida + formoterol | - | jantar:2 peqAlmoco:2 | diaria | - | ?"],
      ["Levotiroxina 75 em jejum de manhã", "levotiroxina sodica | 0.075 mg | jejum:1 | diaria | - | ?"],
      ["Sinvastatina 20 mg 1 cp ao jantar às 20h", "sinvastatina | 20 mg | jantar:1 | diaria | às 20h"],
      ["Carzap Am 5 mg + 8 mg ao jantar", "amlodipina + candesartan | 5 mg + 8 mg | jantar:1 | diaria | -"],
      ["Cyclo 3 150 mg + 150 mg + 100 mg ao jantar", "hesperidina + ruscus aculeatus + acido ascorbico | 150 mg + 150 mg + 100 mg | jantar:1 | diaria | -"],
      ["Enalapril 20 mg tomar 10 mg ao deitar", "enalapril | - | deitar:1 | diaria | - | ?"],
      ["Losartan 100 mg (25 mg de manhã)", "losartan | - | peqAlmoco:1 | diaria | - | ?"],
      ["Ramipril 2,5 mg - 5 mg", "ramipril | - | - | diaria | - | ?"],
      ["Blopress 16 12,5", "candesartan | - | - | diaria | - | ?"],
      ["AAS 100 Ramipril 5", "acido acetilsalicilico | - | - | diaria | - | ?"],
      ["AAS 100 ao almoço Ramipril 5 ao jantar", "acido acetilsalicilico | - | - | diaria | - | ?"],
      ["Amlodipina 5mg Ramipril 10mg Bisoprolol 2,5mg", "amlodipina | - | - | diaria | - | ?"],
      ["Triplixam 5/1,25/5 1+0+0", "perindopril + indapamida + amlodipina | 5 mg + 1.25 mg + 5 mg | peqAlmoco:1 | diaria | -"],
      ["Exforge HCT 5/160/12,5 1+0+0", "amlodipina + valsartan + hidroclorotiazida | 5 mg + 160 mg + 12.5 mg | peqAlmoco:1 | diaria | -"],
      ["Stalevo 100/25/200 1+1+1", "levodopa + carbidopa + entacapona | 100 mg + 25 mg + 200 mg | almoco:1 jantar:1 peqAlmoco:1 | diaria | -"],
      ["Exforge HCT 5/160/12,5 1 ao PA", "amlodipina + valsartan + hidroclorotiazida | 5 mg + 160 mg + 12.5 mg | peqAlmoco:1 | diaria | -"],
      ["Ramipril 5 mg 56 unidades ao jantar", "ramipril | 5 mg | jantar:1 | diaria | -"],
      ["Macrogol 10 g 20 saquetas 1 ao jantar", "macrogol | 10000 mg | jantar:1 | diaria | -"],
      ["Salbutamol 100 µg/dose 200 doses 2 puffs sos", "salbutamol | 100 µg/dose | sos:2 | diaria | -"],
      ["Metotrexato 2,5 mg 4 cp Domingos Silva", "metotrexato | 2.5 mg | - | diaria | 4 cp | ?"],
    ]);
    // dia da semana com a parte do dia, xaropes e soluções (ml), «Domingos» como nome
    confere(tudo, [
      ["Metotrexato 2,5 mg 4 cp ao sábado de manhã", "metotrexato | 2.5 mg | peqAlmoco:4 | semanal | ao sábado | ?"],
      ["Metotrexato 2,5 mg 4 cp ao domingo de manhã", "metotrexato | 2.5 mg | peqAlmoco:4 | semanal | ao domingo | ?"],
      ["Metotrexato 2,5 mg 4 cp à segunda de manhã", "metotrexato | 2.5 mg | peqAlmoco:4 | semanal | à segunda-feira | ?"],
      ["Metotrexato 2,5 mg 4 cp à 2ª de manhã", "metotrexato | 2.5 mg | peqAlmoco:4 | semanal | à segunda-feira | ?"],
      ["Metotrexato 2,5 mg 4 cp sexta de manhã", "metotrexato | 2.5 mg | peqAlmoco:4 | semanal | à sexta-feira | ?"],
      ["Metotrexato 2,5 mg 4 cp ao sábado à tarde", "metotrexato | 2.5 mg | - | semanal | 4 cp ao sábado à tarde | ?"],
      ["Metotrexato 2,5 mg 4 cp ao sábado à noite", "metotrexato | 2.5 mg | deitar:4 | semanal | ao sábado | ?"],
      ["Alendronato 70 mg ao domingo de manhã em jejum", "acido alendronico | 70 mg | jejum:1 | semanal | ao domingo | ?"],
      ["Ácido fólico 5 mg à terça de manhã", "acido folico | 5 mg | peqAlmoco:1 | semanal | à terça-feira | ?"],
      ["Levotiroxina 100 2ª a 6ª de manhã", "levotiroxina sodica | 0.1 mg | - | diaria | 2ª a 6ª de manhã | ?"],
      ["Levotiroxina 100 de segunda a sexta de manhã", "levotiroxina sodica | 0.1 mg | - | diaria | de segunda a sexta de manhã | ?"],
      ["Furosemida 40 2ª, 4ª e 6ª de manhã", "furosemida | 40 mg | - | diaria | 2ª, 4ª e 6ª de manhã | ?"],
      ["Keppra 100 mg/ml 5 ml de manhã e à noite", "levetiracetam | 100 mg/ml | - | diaria | 5 ml de manhã e à noite | ?"],
      ["Depakine 200 mg/ml 2,5 ml de manhã e à noite", "acido valproico | 200 mg/ml | - | diaria | 2,5 ml de manhã e à noite | ?"],
      ["Risperidona 1 mg/ml 0,5 ml ao deitar", "risperidona | 1 mg/ml | - | diaria | 0,5 ml ao deitar | ?"],
      ["Sertralina 20 mg/ml 2,5 ml de manhã", "sertralina | 20 mg/ml | - | diaria | 2,5 ml de manhã | ?"],
      ["Amoxicilina 250 mg/5 ml 10 ml 8/8h", "amoxicilina | 250 mg/5 ml | - | diaria | 10 ml 8/8h | ?"],
      ["Paracetamol 40 mg/ml 15 ml SOS", "paracetamol | 40 mg/ml | - | diaria | 15 ml SOS | ?"],
      ["Lactulose 15 ml ao deitar", "lactulose | - | - | diaria | 15 ml ao deitar | ?"],
      ["Lactulose 15 ml 8/8h", "lactulose | - | - | diaria | 15 ml 8/8h | ?"],
      ["Keppra 100 mg/ml 5 ml Maria Inventada 999999999 de manhã", "levetiracetam | 100 mg/ml | - | diaria | - | ?"],
      ["Keppra 100 mg/ml 5 ml de manhã Maria Inventada 999999999", "levetiracetam | 100 mg/ml | - | diaria | 5 ml de manhã | ?"],
      ["Enoxaparina 40 mg/0,4 ml 1x/dia", "enoxaparina sodica | 40 mg/0.4 ml | peqAlmoco:1 | diaria | - | ?"],
      ["Brinzolamida, [Azopt], 10 mg/ml, 1 gota em cada olho, duas vezes por dia", "brinzolamida | 10 mg/ml | jantar:1 peqAlmoco:1 | diaria | em cada olho | ?"],
      ["LOSARTAN 50 MG 1 CP AO JANTAR MARIA DOMINGOS", "losartan | 50 mg | - | diaria | 1 CP AO JANTAR | ?"],
      ["Losartan 50 mg 1 cp ao jantar maria domingos", "losartan | 50 mg | - | diaria | 1 cp ao jantar | ?"],
      ["Metotrexato 2,5 mg 4 cp aos domingos ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | ao domingo | ?"],
      ["Metotrexato 2,5 mg 4 cp todos os domingos ao almoço", "metotrexato | 2.5 mg | almoco:4 | semanal | ao domingo | ?"],
      ["METOTREXATO 2,5 MG 4 CP AOS DOMINGOS AO ALMOÇO", "metotrexato | 2.5 mg | almoco:4 | semanal | ao domingo | ?"],
      ["Ácido fólico 5 mg sábados e domingos ao almoço", "acido folico | 5 mg | almoco:1 | bissemanal | ao domingo e ao sábado | ?"],
      ["Alprazolam 0,5 mg 0+0+0+1 em SOS", "alprazolam | 0.5 mg | - | diaria | 0+0+0+1 em SOS | ?"],
      ["Paracetamol 1000 mg 1+1+1 se necessário", "paracetamol | 1000 mg | - | diaria | 1+1+1 se necessário | ?"],
      ["Ramipril 10 mg 1-0-1 SOS", "ramipril | 10 mg | - | diaria | 1-0-1 SOS | ?"],
      ["Ramipril 10 mg 1-0-1", "ramipril | 10 mg | jantar:1 peqAlmoco:1 | diaria | -"],
      ["Furosemida 40 1½ de manhã", "furosemida | 40 mg | peqAlmoco:1.5 | diaria | -"],
      ["Furosemida 40 mg 2½ cp ao almoço", "furosemida | 40 mg | almoco:2.5 | diaria | -"],
      ["Sintrom 4 mg 1¼ ao jantar", "acenocumarol | 4 mg | jantar:1.25 | diaria | -"],
      ["Furosemida 40 1½ a 2 cp de manhã", "furosemida | 40 mg | - | diaria | 1½ a 2 cp de manhã | ?"],
      ["Sintrom 4 mg ½ ao jantar", "acenocumarol | 4 mg | jantar:0.5 | diaria | -"],
      ["Digoxina 0,25 mg 1/2 cp ao almoço dias úteis", "digoxina | 0.25 mg | - | diaria | 1/2 cp ao almoço dias úteis | ?"],
      ["Varfarina 5 mg 1 cp ao jantar dias ímpares", "varfarina | 5 mg | - | diaria | 1 cp ao jantar dias ímpares | ?"],
      ["Varfarina 5 mg 1 cp ao jantar dias pares", "varfarina | 5 mg | - | diaria | 1 cp ao jantar dias pares | ?"],
      ["Varfarina 5 mg 1 cp ao jantar em dias intercalados", "varfarina | 5 mg | jantar:1 | alternados | -"],
      ["Furosemida 40 1 de manhã e tarde", "furosemida | 40 mg | - | diaria | 1 de manhã e tarde | ?"],
      ["Furosemida 40 1 de manhã e 1 à tarde", "furosemida | 40 mg | - | diaria | 1 de manhã e 1 à tarde | ?"],
      ["Metotrexato 2,5 mg 4 cp ao domingo de tarde", "metotrexato | 2.5 mg | - | semanal | 4 cp ao domingo de tarde | ?"],
      ["Levotiroxina 100 mcg 1 comprimido em jejum, dias úteis", "levotiroxina sodica | 0.1 mg | - | diaria | 1 comprimido em jejum, dias úteis | ?"],
    ]);
    t('«Xanax XR 1 mg» é o de libertação prolongada; «Xanax 1 mg» não', /xr/i.test(um('Xanax XR 1 mg').entry.apres[um('Xanax XR 1 mg').apresIdx][0]) && !/xr/i.test(um('Xanax 1 mg').entry.apres[um('Xanax 1 mg').apresIdx][0]));
    win.openListModal(); doc.getElementById('listRawText').value = 'Xanax XR 1 mg ao deitar'; win.analyseListText();
    t('«Xanax XR»: o cartão mostra o nome e a dose escolhida', /Xanax Xr/.test(doc.getElementById('lpCard_0').textContent) && doc.getElementById('lpDose_0').selectedOptions[0].textContent === '1 mg');
    t('foto: «Letter 88 microgramas» não é 0.1 mg (o Letter só existe em 0.1)', foto('Letter 88 microgramas') === 'levotiroxina sodica | - | ?' && foto('Letter 100 microgramas') === 'levotiroxina sodica | 0.1 mg | ?');
    // o mais de 12 partes com «+» não é um fármaco
    { const t0 = Date.now(), r = ler(Array(2000).fill('Losartan').join(' + ')); t('«Losartan + Losartan + …» sem fim: não reconhecido, e depressa', r.length === 1 && !r[0].entry && Date.now() - t0 < 300); }
    // nas notas nunca entra o nome nem o n.º do utente, escritos antes, no meio ou depois
    {
      const DE_FORA = ['Maria Inventada 999999999', 'Domingos Inventado 912 345 678', 'Inventada, Maria (n.º 123 456 789)', 'Maria Domingos 12/03/1950', 'MARIA DOMINGOS'];
      const CASOS = [['Lantus', '20 UI', 'ao deitar'], ['Lantus', '20 UI de manhã e 10 UI', 'ao deitar'], ['Lantus', '20', 'ao deitar'], ['Actrapid', '8 UI', 'SOS'], ['Metotrexato 2,5 mg', '4 cp', 'ao domingo'],
        ['Furosemida 40', '1 cp', '2ª, 4ª e 6ª'], ['Trazodona 150', '2/3 cp', 'ao deitar'], ['Furosemida 40', '1 a 2 cp', 'de manhã'], ['Furosemida 40', '2 cp de manhã', 'e 1 ao almoço'], ['Vitamina D 22400', '1 cp', '15/15 dias'],
        ['Azitromicina 500 mg', '1 cp', '3x semana'], ['Zolpidem 10', '1 cp ao deitar', 'SOS'], ['Paracetamol 1 g', '1 cp 8/8h', 'SOS'], ['Bisoprolol 5', 'passa a 2,5', 'de manhã'], ['Levotiroxina 100', 'em jejum 30 min antes', 'do pequeno-almoço'], ['Keppra 100 mg/ml', '5 ml', 'de manhã e à noite'], ['Metotrexato 2,5 mg', '4 cp', 'ao sábado de manhã']];
      const guarda = win.eval('JSON.stringify(medications)'), maus = [], PROIBIDO = /mari|inventad|domingos|999|912|345|678|123|456|789|1950|12\/03|n\.º/i; let vistos = 0;
      CASOS.forEach(([a, b, c]) => DE_FORA.forEach((x) => [`${x} ${a} ${b} ${c}`, `${a} ${x} ${b} ${c}`, `${a} ${b} ${x} ${c}`, `${a} ${b} ${c} ${x}`].forEach((linha) => {
        win.eval('medications=[]'); win.openListModal(); doc.getElementById('listRawText').value = linha; win.analyseListText();
        win.eval("listPending=listPending.filter(p=>p.entry); listPending.forEach(p=>{ if(p.apresIdx==null) p.apresIdx=0; if(!SLOT_IDS.some(s=>p.slots[s])) p.slots.jantar=1; })");   // o médico completa
        const notas = win.eval('JSON.stringify(listPending.map(p=>p.notes))'); if (win.eval('listPending.length')) { vistos++; win.confirmListAdd(); }
        const campos = win.eval("JSON.stringify(medications.map(m=>[m.notes,m.freq,m.jejum,m.peqAlmoco,m.almoco,m.lanche,m.jantar,m.deitar,m.sos]))") + win.eval("medications.map(m=>tomasPorExtenso(m)).join()");
        if (PROIBIDO.test(notas + campos) || win.eval('medications.some(m=>(m.notes||"").length>260)')) maus.push(linha + ' => ' + notas + campos);
      })));
      win.eval('medications=' + guarda);
      t(`${vistos} linhas com nome e n.º inventados: nada disso fica nas notas nem nas tomas` + (maus.length ? ' ' + maus.slice(0, 3).join(' ## ') : ''), vistos > 150 && !maus.length);
      win.closeListModal();
    }
    // a mesma dose em dois produtos da marca: sugerido, com o outro à vista
    confere(lista, [['Canesten 10 mg/g', 'clotrimazol | 10 mg/g | ?'], ['Canesten Unidia 10 mg/g', 'bifonazol | 10 mg/g'], ['Clotrimazol 10 mg/g', 'clotrimazol | 10 mg/g']]);
    win.openListModal(); doc.getElementById('listRawText').value = 'Canesten 10 mg/g ao deitar'; win.analyseListText();
    t('«Canesten 10 mg/g» mostra o Canesten Unidia como alternativa', /Também pode ser: Canesten Unidia \(Bifonazol\)/.test(doc.getElementById('lpCard_0').textContent));
    const SIT = 'sitagliptina | 100 mg | ?';
    confere(foto, [
      ['Januvia\nSitagliptina\n100 mg', SIT], ['Xelevia 100 mg', SIT], ['Sitagliptina 100 mg', SIT], ['Levodopa 250 mg', ''], ['Etinilestradiol 0,03 mg', ''],
      ['Levodopa\nCarbidopa\n250 mg + 25 mg', 'levodopa + carbidopa | 250 mg + 25 mg | ?'],
      ['Sitagliptina + Cloridrato de metformina Mylan\n50 mg + 1000 mg', 'metformina + sitagliptina | 1000 mg + 50 mg | ?'],
      ['Humalog\nMix25\n100 U/ml', MIX], ['Humalog KwikPen\nMix 25', MIX],
      ['Blopress\nBlopress', 'candesartan | - | ?'], ['Telfast 120 mg', 'fexofenadina | 120 mg | ?'], ['Telfast\n120 mg', 'fexofenadina | 120 mg | ?'],
      ['Aero OM', 'simeticone | - | ?'], ['Aero-OM.', 'simeticone | - | ?'], ['Neo Sinefrina', 'fenilefrina | - | ?'], ['Canesten, creme', 'clotrimazol | 10 mg/g | ?'],
      ['Neo-Sinefrina\nAlergo', BEC], ['Aero-OM\nLaxante', 'bisacodilo | 5 mg | ?'], ['Dolostop\nDuo', 'ibuprofeno + paracetamol | 150 mg + 500 mg | ?'],
      ['Canesten\nUnidia\n10 mg/g', 'bifonazol | 10 mg/g | ?'], ['Cetix\nSpray Nasal', BUD],
      ['Calcium D Sandoz\nCarbonato de cálcio + Colecalciferol\n1500 mg + 400 U.I.', 'carbonato de calcio + colecalciferol | 1500 mg + 400 U.I. | ?'],
      ['Losartan 50 mg + 12,5 mg', 'losartan | - | ?'], ['Losartan 150 mg', 'losartan | - | ?'], ['Olmetec 20 mg', 'olmesartan medoxomilo | - | ?'],
      ['Perindopril + Xptolina\n4 mg', 'perindopril | - | ?'], ['Fentanilo\n100 µg/h', 'fentanilo | 100 µg/h | ?'],
      ['Lasix 40 mg\nCanesten\nClotrimazol 10 mg/g', 'furosemida | 40 mg | ? ## clotrimazol | 10 mg/g | ?'],
    ]);
    t('foto: dois fármacos igualmente parecidos, nenhum', win.eval(`(()=>{ const n=[...buildNameIndex().exact.keys()].filter(a=>/^[a-z]{6,9}$/.test(a)); let mau=0, vistos=0;
      for(const a of n.slice(0,400)){ const c=a.slice(0,-1)+'q', f=fuzzyAlias(c); if(!f) continue; vistos++; const d=editDistance(f.alias,c);
        const outros=buildNameIndex().byFirst.get(c[0]).filter(([x,r])=>editDistance(x,c)===d && !r.some(y=>f.recs.some(z=>z.key===y.key))); if(f.alias[0]===c[0] && outros.length) mau++; }
      return vistos>50 && mau===0; })()`));
    // botão «Procurar»
    const procurar = (linha, nome) => { win.openListModal(); doc.getElementById('listRawText').value = linha; win.analyseListText();
      const i = win.eval('listPending.findIndex(p=>!p.entry)'); doc.getElementById('lpName_' + i).value = nome; win.listRetryName(i);
      const e = doc.getElementById('lpNameErr_' + i); return { lista: win.eval(`listPending.map(${mostra}).join(' ## ')`), erro: e && !e.classList.contains('hidden') ? e.innerText : '', tomas: win.eval('JSON.stringify(listPending[' + i + '].slots)') }; };
    let pr = procurar('Xptol 120 mg ao jantar', 'Telfast');
    t('«Procurar» usa a dose e as tomas da linha', pr.lista === 'fexofenadina | 120 mg' && pr.tomas === '{"jantar":1}');
    pr = procurar('Xptol 20 UI ao deitar', 'Lantus');
    t('«Procurar» uma insulina: as unidades ficam nas tomas', pr.lista === 'insulina glargina | 100 U/ml | ?' && pr.tomas === '{"deitar":20}');
    [['Xptol 40 mg 1/2 de manhã', 'Furosemida', 'furosemida | 40 mg', '{"peqAlmoco":0.5}'], ['Xptol 5 1/2 ao jantar', 'Bisoprolol', 'bisoprolol | 5 mg', '{"jantar":0.5}'], ['Xptol 5 mg 2 ao jantar', 'Bisoprolol', 'bisoprolol | 5 mg', '{"jantar":2}'],
      ['Xptol 20 UI de manhã e 10 UI ao deitar', 'Lantus', 'insulina glargina | 100 U/ml | ?', '{}'], ['Xptol 2,5 mg 4 cp ao domingo', 'Metotrexato', 'metotrexato | 2.5 mg | ?', '{"peqAlmoco":4}']].forEach(([linha, nome, certo, ts]) => {
      pr = procurar(linha, nome); t(`«Procurar»: «${linha}» com «${nome}» → ${ts}`, pr.lista === certo && pr.tomas === ts); });
    t('«Procurar» com um nome de vários: pede a substância', /Há vários medicamentos com este nome/.test(procurar('Xptol ao jantar', 'Vicks').erro));
    t('«Procurar» com um nome que não existe', /Não corresponde a nenhum medicamento/.test(procurar('Xptol ao jantar', 'Zzzzzz').erro));
    win.closeListModal();
  }
}

secao('16c. Janelas: selecionar texto e largar o rato fora não fecha');
{
  const m = doc.getElementById('listModal');
  win.openListModal();
  const caixa = doc.getElementById('listRawText');
  caixa.dispatchEvent(new win.MouseEvent('mousedown', { bubbles: true }));
  m.dispatchEvent(new win.MouseEvent('mouseup', { bubbles: true }));
  m.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  t('começou dentro e acabou no fundo: fica aberta', !m.classList.contains('hidden'));
  m.dispatchEvent(new win.MouseEvent('mousedown', { bubbles: true }));
  m.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  t('clique no fundo escuro: fecha', m.classList.contains('hidden'));
}

secao('17. Sobre: data da base do Infarmed');
{
  const el = doc.getElementById('sobreDataBase');
  t('existe o parágrafo da data', !!el);
  win.showMedsDate();
  t('mostra o dia, o mês por extenso e o ano', /^Dados do Infarmed de \d{1,2} de \p{L}+ de \d{4}\.$/u.test(el.textContent));
  SET('MEDS_UPDATED_AT', String(Date.UTC(2026, 11, 4, 12)));
  win.showMedsDate();
  t('a data vem de MEDS_UPDATED_AT', el.textContent === 'Dados do Infarmed de 4 de dezembro de 2026.');
  t('fica dentro do bloco dos medicamentos e preços', /Medicamentos, apresentações e preços/.test(el.parentElement.textContent));
}

secao('18. Interações: sentido das frases, fármacos acrescentados e associações');
{
  const fi = (a, b) => win.findInteraction(a, b);
  const frase = (a, b) => (fi(a, b) || {}).desc || '';
  // sentido: o fármaco afetado é o que a frase diz
  t('AAS aumenta o efeito anticoagulante da varfarina (e não o contrário)',
    frase('varfarina', 'acido acetilsalicilico') === 'Ácido acetilsalicílico pode aumentar o efeito anticoagulante de Varfarina.');
  t('a frase é a mesma seja qual for a ordem do par',
    frase('acido acetilsalicilico', 'varfarina') === frase('varfarina', 'acido acetilsalicilico'));
  t('claritromicina sobe a concentração da sinvastatina',
    frase('sinvastatina', 'claritromicina') === 'A concentração sérica de Sinvastatina pode aumentar quando associado a Claritromicina.');
  t('claritromicina diminui o metabolismo da varfarina',
    frase('varfarina', 'claritromicina') === 'O metabolismo de Varfarina pode diminuir quando associado a Claritromicina.');
  t('ibuprofeno diminui o efeito anti-hipertensor do bisoprolol',
    frase('bisoprolol', 'ibuprofeno') === 'Ibuprofeno pode diminuir o efeito anti-hipertensor de Bisoprolol.');
  t('gemfibrozil aumenta o risco de miopatia da sinvastatina',
    frase('sinvastatina', 'gemfibrozil') === 'Gemfibrozil pode aumentar o risco de miopatia e rabdomiólise associado a Sinvastatina.');
  t('indutores continuam certos (carbamazepina e apixabano)',
    frase('apixabano', 'carbamazepina') === 'O metabolismo de Apixabano pode aumentar quando associado a Carbamazepina.');
  t('omeprazol e clopidogrel continua certo',
    frase('clopidogrel', 'omeprazol') === 'Omeprazol pode diminuir o efeito antiagregante plaquetário de Clopidogrel.');
  t('nenhum modelo ficou sem {A} ou sem {B}', G('INTER_TMPL').every(m => m.includes('{A}') && m.includes('{B}')));

  // fármacos que não estavam ligados
  t('lítio + lisinopril tem interação com descrição', !!frase('litio', 'lisinopril'));
  t('lítio + hidroclorotiazida tem interação', !!fi('litio', 'hidroclorotiazida'));
  t('cloreto de potássio + espironolactona tem interação', !!fi('cloreto de potassio', 'espironolactona'));
  t('sulfato ferroso + levotiroxina tem interação', !!fi('sulfato ferroso', 'levotiroxina sodica'));
  t('insulina pré-misturada tem interações', !!fi('insulina humana (soluvel + isofanica)', 'bisoprolol'));
  {
    const a = fi('valproato semisodico', 'lamotrigina'), b = fi('acido valproico', 'lamotrigina');
    t('o valproato semissódico herda as interações do ácido valpróico', !!a && !!b && a.lv === b.lv);
    t('a frase herdada usa o nome do próprio fármaco', !!a && /Valproato semiss?ódico/i.test(a.desc || '') && !/Ácido valpróico/i.test(a.desc || ''));
  }
  t('todos os pares apontam para substâncias e modelos que existem', G('INTER_PAIRS').every(p =>
    p[0] !== p[1] && p[0] < G('INTER_SUBST').length && p[1] < G('INTER_SUBST').length && p[3] < G('INTER_TMPL').length && p[2] >= 0 && p[2] <= 3));
  t('não há pares repetidos', new Set(G('INTER_PAIRS').map(p => Math.min(p[0], p[1]) + '|' + Math.max(p[0], p[1]))).size === G('INTER_PAIRS').length);

  // nomes com «+» dentro de parênteses são uma substância só
  t('insulina pré-misturada é um só componente', G('MEDS_BY_KEY').get('insulina humana (soluvel + isofanica)').comp.length === 1);
  t('sem nomes partidos a meio dos parênteses', !Object.keys(G('PRETTY')).some(k => (k.match(/\(/g) || []).length !== (k.match(/\)/g) || []).length));

  // componentes do mesmo comprimido não são assinalados entre si
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: false, inter: true, price: false, combo: false, stopp: false };
  const add = (key) => {
    const e = G('MEDS_BY_KEY').get(key); const a = escolher(key);
    G('medications').push({ id: G('medications').length + 1, key, dci: e.dci, comp: e.comp,
      nome: a[0], forma: a[1], doseTxt: a[2], emb: a[3], pvp: a[4], pu: a[5],
      jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' });
  };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(true, opts); return rc.textContent; };
  t('a base regista amlodipina + valsartan como interação', !!fi('amlodipina', 'valsartan'));
  SET('medications', '[]'); add('amlodipina'); add('valsartan');
  t('separados: a interação é assinalada', /Amlodipina \+ Valsartan/.test(analisar()));
  SET('medications', '[]'); add('amlodipina + valsartan');
  t('no mesmo comprimido: não é assinalada', /Sem interações conhecidas/.test(analisar()));
  SET('medications', '[]'); add('amlodipina + valsartan'); add('ibuprofeno');
  {
    const txt = analisar();
    t('associação + outro fármaco: só aparecem as interações com o outro', /Ibuprofeno/.test(txt) && !/Amlodipina \+ Valsartan(?! \+)/.test(txt.replace(/Amlodipina \+ Valsartan \+ /g, '')));
  }
  SET('medications', '[]');

  // fontes citadas
  const sobreTxt = html.slice(html.indexOf('Interações medicamentosas</p>'), html.indexOf('Interações medicamentosas</p>') + 2600);
  t('«Sobre» cita o DrugBank e o DDInter', /DrugBank/.test(sobreTxt) && /DDInter/.test(sobreTxt) && /CC BY-NC-SA 4\.0/.test(sobreTxt));
}

secao('19. Equivalências: revisão de potência');
{
  const E = G('EQUIV_DOSE');
  const tem = (a, b) => { const [s, mg] = [b.slice(0, b.lastIndexOf('@')), +b.slice(b.lastIndexOf('@') + 1)]; return !!E[a] && E[a][1].some(x => x[0] === s && x[1] === mg); };
  t('todas as equivalências valem nos dois sentidos', Object.entries(E).every(([k, r]) => r[1].every(([s, mg]) => tem(s + '@' + mg, k))));
  t('nenhuma dose é equivalente a outra dose da mesma substância', Object.entries(E).every(([k, r]) => r[1].every(([s]) => s !== k.slice(0, k.lastIndexOf('@')))));
  t('cada dose está na classe da sua substância', Object.entries(E).every(([k, r]) => G('EQUIV_CLASSES')[r[0]].keys.includes(k.slice(0, k.lastIndexOf('@')))));
  t('ramipril 2,5 mg ↔ perindopril 4 e 5 mg', tem('ramipril@2.5', 'perindopril@4') && tem('ramipril@2.5', 'perindopril@5') && !tem('ramipril@2.5', 'perindopril@2'));
  t('ramipril 5 mg ↔ perindopril 8 e 10 mg', tem('ramipril@5', 'perindopril@8') && tem('ramipril@5', 'perindopril@10') && !tem('ramipril@5', 'perindopril@4'));
  t('ramipril e perindopril coerentes com o enalapril', ['enalapril@5', 'enalapril@10', 'enalapril@20'].every(k => {
    const r = E[k][1].filter(x => x[0] === 'ramipril').map(x => 'ramipril@' + x[1]);
    const p = E[k][1].filter(x => x[0] === 'perindopril').map(x => 'perindopril@' + x[1]);
    return r.every(a => p.every(b => tem(a, b)));
  }));
  t('pitavastatina 2 mg ↔ atorvastatina 10 mg (e não 20)', tem('pitavastatina@2', 'atorvastatina@10') && !tem('pitavastatina@2', 'atorvastatina@20'));
  t('pitavastatina 4 mg ↔ atorvastatina 20 mg (e não 40 nem 80)', tem('pitavastatina@4', 'atorvastatina@20') && !tem('pitavastatina@4', 'atorvastatina@40') && !tem('pitavastatina@4', 'atorvastatina@80'));
  t('telmisartan 40 mg já não equivale a olmesartan 40 mg', tem('telmisartan@40', 'olmesartan medoxomilo@20') && !tem('telmisartan@40', 'olmesartan medoxomilo@40'));
  t('losartan 100 mg já não equivale a candesartan 32 mg', tem('losartan@100', 'candesartan@16') && !tem('losartan@100', 'candesartan@32'));
  t('sinvastatina 40 mg já não equivale a sinvastatina 20 mg + ezetimiba', !tem('sinvastatina@40', 'sinvastatina + ezetimiba@20'));
  // degraus: se A ≡ B e B ≡ C (e C não é a substância de A), então A ≡ C
  const subst = k => k.slice(0, k.lastIndexOf('@'));
  t('a tabela é feita de degraus (duas trocas seguidas nunca mudam a dose de partida)', Object.entries(E).every(([a, r]) =>
    r[1].every(([sb, mb]) => E[sb + '@' + mb][1].every(([sc, mc]) => sc === subst(a) ? (sc + '@' + mc === a || sc === 'perindopril') : tem(a, sc + '@' + mc)))));
  t('só o perindopril tem duas doses no mesmo degrau (os dois sais)', Object.entries(E).every(([a, r]) => {
    const n = {}; r[1].forEach(([s]) => { n[s] = (n[s] || 0) + 1; });
    return Object.entries(n).every(([s, q]) => q === 1 || (s === 'perindopril' && q === 2));
  }));
  t('trandolapril 4 mg ↔ ramipril 10 mg', tem('trandolapril@4', 'ramipril@10'));
  t('valsartan 320 mg ↔ candesartan 32 mg', tem('valsartan@320', 'candesartan@32'));
  t('olmesartan 20 mg fica só no degrau do losartan 50 mg', tem('olmesartan medoxomilo@20', 'losartan@50') && !tem('olmesartan medoxomilo@20', 'losartan@100'));
  t('atorvastatina 20 mg ↔ rosuvastatina 10 mg (e não 5)', tem('atorvastatina@20', 'rosuvastatina@10') && !tem('atorvastatina@20', 'rosuvastatina@5'));
  t('pravastatina 20 mg ↔ sinvastatina 10 mg', tem('pravastatina@20', 'sinvastatina@10'));
  t('pravastatina 10 mg não tem equivalente', !E['pravastatina@10']);
}

secao('19d-1. Trocas de estatina que o RCM não deixa; benzodiazepinas e tricíclicos completos');
{
  SET('clinicalData', 'null');
  const opts = { dup: false, dose: false, inter: false, price: true, combo: true, stopp: true };
  const guia = (...linhas) => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); linhas.forEach(([key, doseTxt, forma], i) => {
    const e = G('MEDS_BY_KEY').get(key), a = escolher(key, doseTxt, forma);
    G('medications').push({ id: 700 + i, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5],
      jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }); }); };
  const correr = (idoso) => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(!!idoso, opts); return G('lastAnalysisItems'); };
  // o que «Equivalências» propõe para esta guia (curta ou «todas»: são as mesmas linhas)
  const trocas = (...linhas) => { guia(...linhas); return correr().filter(i => i.equiv).flatMap(i => i.equiv.rows.map(r => r.label)); };
  const da = (lista, re) => lista.filter(x => re.test(x)).join(' | ');

  t('atorvastatina 10 sozinha: a sinvastatina 40 continua a aparecer', da(trocas(['atorvastatina', '10 mg']), /^Sinvastatina 40/) !== '');
  for (const k of ['amlodipina', 'amiodarona', 'verapamilo', 'diltiazem']) {
    t(`atorvastatina 10 + ${k}: não propõe sinvastatina 40`, da(trocas(['atorvastatina', '10 mg'], [k]), /^Sinvastatina/) === '');
    t(`atorvastatina 80 + ${k}: não propõe sinvastatina 40 + ezetimiba`, da(trocas(['atorvastatina', '80 mg'], [k]), /^Sinvastatina/) === '');
    t(`pravastatina 40 + ${k}: sinvastatina 20 continua a aparecer`, da(trocas(['pravastatina', '40 mg'], [k]), /^Sinvastatina 20/) !== '');
  }
  for (const k of ['claritromicina', 'itraconazol', 'ciclosporina', 'gemfibrozil'])
    t(`rosuvastatina 5 e pravastatina 20 + ${k}: nenhuma sinvastatina`, da([...trocas(['rosuvastatina', '5 mg'], [k]), ...trocas(['pravastatina', '20 mg'], [k])], /^Sinvastatina/) === '');
  for (const k of ['fenofibrato', 'bezafibrato', 'gemfibrozil']) {
    t(`atorvastatina 80 + ${k}: não propõe rosuvastatina 40`, da(trocas(['atorvastatina', '80 mg'], [k]), /^Rosuvastatina 40/) === '');
    t(`atorvastatina 40 + ${k}: rosuvastatina 20 continua a aparecer`, da(trocas(['atorvastatina', '40 mg'], [k]), /^Rosuvastatina 20/) !== '');
  }
  t('atorvastatina 10 e 80 + ciclosporina: nenhuma rosuvastatina', da([...trocas(['atorvastatina', '10 mg'], ['ciclosporina']), ...trocas(['atorvastatina', '80 mg'], ['ciclosporina'])], /rosuvastatina/i) === '');
  t('o que trava pode vir dentro de uma associação (valsartan + amlodipina)', da(trocas(['atorvastatina', '10 mg'], ['amlodipina + valsartan', '5 mg + 80 mg']), /^Sinvastatina/) === '');
  t('cremes, champôs e pastas não contam (cetoconazol, eritromicina)', ['cetoconazol', 'eritromicina'].every(k => da(trocas(['atorvastatina', '10 mg'], [k, null, /creme/i]), /^Sinvastatina 40/) !== ''));
  t('uma guia sem a forma do fármaco conta como tomada pela boca', (guia(['atorvastatina', '10 mg'], ['cetoconazol', null, /creme/i]), G('medications')[1].forma = '', correr().filter(i => i.equiv).every(i => !i.equiv.rows.some(r => /^Sinvastatina/.test(r.label)))));
  {
    // varrimento: todas as estatinas à venda na tabela × todos os fármacos com regra
    const maus = []; let vistas = 0;
    const SIM0 = ['claritromicina', 'itraconazol', 'ciclosporina', 'gemfibrozil'], SIM20 = ['amlodipina', 'amiodarona', 'verapamilo', 'diltiazem'], FIB = ['fenofibrato', 'bezafibrato', 'gemfibrozil'];
    const produtos = G('MEDS').filter(m => m[2].some(c => /statina$/.test(c) && c !== 'nistatina')).flatMap(m => [...new Set(m[3].map(a => a[2]))].map(d => [m[0], d]));
    for (const p of produtos) for (const k of [...SIM0, ...SIM20, ...FIB]) {
      if (p[0].split(' + ').includes(k)) continue;
      for (const l of trocas(p, [k])) {
        vistas++;
        const s = /sinvastatina ([\d.,]+)/i.exec(l), r = /rosuvastatina ([\d.,]+)/i.exec(l);
        if ((s && (SIM0.includes(k) || (SIM20.includes(k) && +s[1] > 20))) || (r && (k === 'ciclosporina' || (FIB.includes(k) && +r[1] > 20)))) maus.push(`${p.join(' ')} + ${k} → ${l}`);
      }
    }
    t(`todas as estatinas à venda com todos os que travam (${produtos.length} produtos, ${vistas} propostas): ` + maus.slice(0, 4).join('; '), produtos.length > 40 && vistas > 500 && !maus.length);
  }

  // todas as benzodiazepinas e tricíclicos da base estão na classe
  const base = [...new Set(G('MEDS').flatMap(m => m[2]))];
  const naBase = (k) => G('MEDS_BY_KEY').has(k), aNoite = !!process.env.GITHUB_ACTIONS;   // à noite, um fármaco que entra ou sai do mercado não pára a atualização
  const falta = (re, cls) => base.filter(k => re.test(k) && !G('DRUG_CLASSES')[cls].includes(k)).join(', ');
  const faltaBzd = falta(/zepam$|zolam$|azepato|clobazam|diazepoxido/, 'Benzodiazepinas');
  t('as benzodiazepinas da base estão todas na classe: ' + faltaBzd, faltaBzd === '' || aNoite);
  const faltaTri = falta(/triptilina$|ipramina$|dosulepina|doxepina|maprotilina/, 'Antidepressivos tricíclicos');
  t('os tricíclicos da base estão todos na classe: ' + faltaTri, faltaTri === '' || aNoite);
  if (aNoite && (faltaBzd || faltaTri)) console.log('::warning::PEMPal: fármacos novos fora da classe: ' + [faltaBzd, faltaTri].filter(Boolean).join(', '));
  const stopp = (k, dx) => { guia([k]); SET('clinicalData', JSON.stringify({ idade: 80, dx, duracoes: {} })); const r = correr(true).filter(i => i.cat === 'stopp').map(i => i.title).join(' | '); SET('clinicalData', 'null'); return r; };
  for (const k of ['temazepam', 'clorazepato dipotassico', 'loflazepato de etilo', 'mexazolam', 'cetazolam', 'clorodiazepoxido + brometo de clidinio'].filter(naBase))
    t(`${k}: STOPP D8/D10, e K1 com quedas`, /STOPP D8\/D10/.test(stopp(k, {})) && /STOPP K1/.test(stopp(k, { quedas: true })));
  if (naBase('dosulepina')) t('dosulepina: STOPP D1/D2, e D1 com glaucoma', /STOPP D1\/D2 — Antidepressivos tricíclicos/.test(stopp('dosulepina', {})) && /STOPP D1 — Tricíclicos/.test(stopp('dosulepina', { glaucoma: true })));
  t('nenhuma classe tem nomes repetidos', Object.values(G('DRUG_CLASSES')).every(v => new Set(v).size === v.length));
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()'); SET('clinicalData', 'null');
}

secao('19d-2. Estatinas: os outros limites dos RCM; dosulepina');
{
  SET('clinicalData', 'null');
  const opts = { dup: false, dose: false, inter: false, price: true, combo: false, stopp: false }, M = G('MEDS_BY_KEY');
  const linha = (id, key, doseTxt) => { const e = M.get(key), a = escolher(key, doseTxt);
    return { id, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', freq: '', notes: '' }; };
  // as doses de «estatina» propostas (sozinha ou em associação) para todas as estatinas da base, com «outro» na guia
  const estatinas = G('MEDS').filter(m => m[2].some(c => /statina$/.test(c) && c !== 'nistatina')).flatMap(m => [...new Set(m[3].map(a => a[2]))].map(d => [m[0], d]));
  const cache = new Map();
  const propostas = (outro) => { if (!cache.has(outro)) cache.set(outro, estatinas.filter(([k]) => !outro || !k.split(' + ').includes(outro)).flatMap(([k, d]) => {
    SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); G('medications').push(linha(700, k, d)); if (outro) G('medications').push(linha(701, outro));
    win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts);
    return G('lastAnalysisItems').filter(i => i.equiv).flatMap(i => i.equiv.rows.map(r => `${k} ${d} → ${r.label}`)); })); return cache.get(outro); };
  const doses = (outro, est) => [...new Set(propostas(outro).map(l => new RegExp('(?:^|[ +])' + est + ' ([\\d.,]+)', 'i').exec(l.split(' → ')[1])).filter(Boolean).map(x => +x[1].replace(',', '.')))].sort((a, b) => a - b);
  for (const [est, ate, ...outros] of [
    ['lovastatina', 0, 'itraconazol', 'claritromicina'],
    ['pitavastatina', 0, 'ciclosporina'],
    ['rosuvastatina', 0, 'ledipasvir', 'voxilaprevir'],
    ['rosuvastatina', 10, 'leflunomida', 'velpatasvir', 'ticagrelor', 'roxadustate'],
    ['atorvastatina', 10, 'ciclosporina'],
    ['atorvastatina', 20, 'voxilaprevir'],
    ['sinvastatina', 10, 'bezafibrato'],
    ['sinvastatina', 20, 'ranolazina', 'acido bempedoico', 'acido bempedoico + ezetimiba']]) for (const c of outros) {
    const k = M.has(c) ? c : [...M.keys()].find(x => x.split(' + ').includes(c));   // o sofosbuvir + velpatasvir só existe em associação
    if (!k) { t(`${c}: não está na base`, !!process.env.GITHUB_ACTIONS); continue; }
    const sem = doses('', est), com = doses(k, est);
    t(`${est} com ${k}: ${ate ? 'só até ' + ate + ' mg' : 'nunca'} (sem ele ${sem.join('/')}; com ele ${com.join('/') || 'nenhuma'})`, sem.some(d => d > ate) && com.every(d => d <= ate) && (!ate || com.length > 0));
  }
  t('a estatina que já está na guia não se mexe', (() => { SET('medications', '[]'); G('medications').push(linha(700, 'sinvastatina', '40 mg'), linha(701, 'bezafibrato')); const f = JSON.stringify(G('medications')); win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return JSON.stringify(G('medications')) === f; })());
  t('nenhum dos fármacos destas regras fica de fora pela forma', G('MEDS').filter(m => m[2].some(c => /^(ledipasvir|voxilaprevir|velpatasvir|leflunomida|ticagrelor|roxadustate|ciclosporina|bezafibrato|ciprofibrato|ranolazina|acido bempedoico|itraconazol|claritromicina)$/.test(c)))
    .every(m => m[3].every(a => !G('FORMA_LOCAL').test(a[1]))));
  t('dosulepina: efeito anticolinérgico e QTc', ['Fármacos com efeito anticolinérgico', 'Fármacos que prolongam o intervalo QTc'].every(c => G('DRUG_CLASSES')[c].includes('dosulepina')));
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19b. Gravidade das interações (DDInter, 14 grupos ATC)');
{
  const S = G('INTER_SUBST'), P = G('INTER_PAIRS');
  const nivel = (a, b) => { const i = S.indexOf(a), j = S.indexOf(b); const p = P.find((q) => (q[0] === i && q[1] === j) || (q[0] === j && q[1] === i)); return p ? p[2] : null; };
  t('digoxina + amiodarona é grave', nivel('digoxina', 'amiodarona') === 0);
  t('sertralina + tramadol é grave', nivel('sertralina', 'tramadol') === 0);
  t('lisinopril + espironolactona é grave', nivel('lisinopril', 'espironolactona') === 0);
  t('sildenafil + nitratos é grave', ['dinitrato de isossorbida', 'mononitrato de isossorbida', 'nitroglicerina'].every((n) => nivel('sildenafil', n) === 0));
  t('menos de metade dos pares sem gravidade', P.filter((p) => p[2] === 3).length / P.length < 0.5);
}

secao('19b. Doses máximas diárias');
{
  SET('clinicalData', 'null');
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: false, dose: true, inter: false, price: false, combo: false, stopp: false };
  const add = (key, doseTxt, tomas) => {
    const e = G('MEDS_BY_KEY').get(key);
    const a = escolher(key, doseTxt);
    G('medications').push(Object.assign({ id: G('medications').length + 1, key, dci: e.dci, comp: e.comp,
      nome: a[0], forma: a[1], doseTxt: a[2], emb: a[3], pvp: a[4], pu: a[5],
      jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }, tomas));
  };
  const analisar = (o = opts) => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(o)); win.runAnalysis(false, o); return rc.textContent; };
  SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '6', almoco: '6', jantar: '6' });
  let txt = analisar();
  t('18 × paracetamol 1000 mg dá alerta', /Dose máxima ultrapassada: Paracetamol/i.test(txt) && /4000 mg por dia/.test(txt));
  t('o separador chama-se «Doses máximas»', [...rc.querySelectorAll('button')].some(b => /Doses máximas/.test(b.textContent)));
  SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '1', almoco: '1', jantar: '1' });
  txt = analisar();
  t('3 × paracetamol 1000 mg não dá alerta', !/ultrapassada/.test(txt) && /dentro do máximo/.test(txt));
  // a soma faz-se entre linhas, também dentro de associações
  add('tramadol + paracetamol', null, { peqAlmoco: '2', almoco: '2', jantar: '2', deitar: '2' });
  const dAssoc = G('medications')[1].doseTxt;
  txt = analisar();
  t('paracetamol isolado + em associação somam (' + dAssoc + ')', /ultrapassada: Paracetamol/i.test(txt));
  // as tomas em SOS não contam
  SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '1', sos: '8' });
  t('o SOS não conta para a dose diária', !/ultrapassada/.test(analisar()));
  // doses por ml não se contam em unidades
  t('mg/ml não se conta por unidade', G('mgPorUnidade')('100 mg/ml') === null && G('mgPorUnidade')('0,4 mg') === 0.4 && G('mgPorUnidade')('1 g') === 1000);
  // desmarcado, não aparece; guias antigas (sem a opção) fazem-no
  SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '6' });
  t('desmarcado não analisa', !/Doses máximas/.test(analisar(Object.assign({}, opts, { dose: false, dup: true }))));
  t('opções antigas sem «dose» analisam na mesma', /ultrapassada/.test(analisar({ dup: true, inter: false, price: false, combo: false, stopp: false })));
  t('o quadro de opções tem «Doses máximas»', !!doc.getElementById('optDose'));
  // máximos mais baixos com a idade
  SET('medications', '[]'); add('citalopram', '20 mg', { peqAlmoco: '1.5' });
  t('citalopram 30 mg: sem alerta no adulto', !/ultrapassada/.test(analisar()));
  win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(true, opts);
  t('citalopram 30 mg: alerta aos 65+', /ultrapassada: Citalopram/i.test(rc.textContent) && /a partir dos 65 anos/.test(rc.textContent));
  SET('medications', '[]'); add('dabigatrano etexilato', '150 mg', { peqAlmoco: '1', jantar: '1' });
  win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(true, opts);
  t('dabigatrano 300 mg: sem alerta só por ser idoso (idade desconhecida)', !/ultrapassada/.test(rc.textContent));
  SET('clinicalData', 'null');
  SET('medications', '[]'); add('metamizol magnesico', '575 mg', { peqAlmoco: '2', almoco: '2', jantar: '2' });
  t('metamizol 6 × 575 mg: sem alerta', !/ultrapassada/.test(analisar()));
  G('medications')[0].deitar = '1';
  t('metamizol 7 × 575 mg: alerta (máximo 3450 mg)', /3450 mg por dia/.test(analisar()));
  SET('medications', '[]'); add('dabigatrano etexilato', '150 mg', { peqAlmoco: '1', jantar: '1' });
  SET('clinicalData', '{idade:82}');
  t('dabigatrano 300 mg: alerta aos 82 anos', /a partir dos 80 anos/.test(analisar()));
  SET('clinicalData', 'null');
}

secao('19c-2. Associações: só com as mesmas doses e o mesmo número de tomas');
{
  SET('clinicalData', 'null'); SET('removedByAnalysis', 'new Set()');
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: true, dose: false, inter: false, price: true, combo: true, stopp: false };
  const add = (key, doseTxt, tomas) => {
    const e = G('MEDS_BY_KEY').get(key);
    const a = escolher(key, doseTxt);
    G('medications').push(Object.assign({ id: 900 + G('medications').length, key, dci: e.dci, comp: e.comp,
      nome: a[0], forma: a[1], doseTxt, put: a[5],
      jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }, tomas));
  };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return rc.textContent; };
  const botoes = () => [...rc.querySelectorAll('button')].filter(b => /applySwapCombo/.test(b.getAttribute('onclick') || ''));
  SET('medications', '[]'); add('ibuprofeno', '600 mg', { peqAlmoco: '1', almoco: '1', jantar: '1' }); add('paracetamol', '1000 mg', { sos: '1' });
  analisar();
  t('ibuprofeno 600 mg 3x/dia + paracetamol 1 g SOS: nenhuma troca proposta', botoes().length === 0);
  win.applySwapCombo([900, 901], 'ibuprofeno + paracetamol');
  t('nem chamando a troca diretamente a guia muda', G('medications').length === 2 && G('medications')[0].doseTxt === '600 mg');
  SET('medications', '[]'); add('amlodipina', '5 mg', { peqAlmoco: '1' }); add('valsartan', '160 mg', { peqAlmoco: '1' });
  analisar();
  t('mesmas doses e horário: propõe a troca', botoes().length > 0);
  win.applySwapCombo([900, 901], 'amlodipina + valsartan');
  let m = G('medications');
  t('a troca fica com as mesmas doses e a mesma toma', m.length === 1 && m[0].doseTxt === '5 mg + 160 mg' && m[0].peqAlmoco === '1' && !m[0].jantar);
  SET('medications', '[]'); add('amlodipina', '10 mg', { peqAlmoco: '1' }); add('valsartan', '160 mg', { peqAlmoco: '1' });
  analisar(); win.applySwapCombo([900, 901], 'amlodipina + valsartan'); m = G('medications');
  t('com amlodipina 10 mg não aparece a de 5 mg', m.length === 2 || m[0].doseTxt === '10 mg + 160 mg');
  SET('medications', '[]'); add('amlodipina', '5 mg', { peqAlmoco: '1' }); add('valsartan', '160 mg', { jantar: '1' });
  // horas diferentes não impedem a troca; o médico vê as horas de hoje e escolhe a que fica
  {
    const txt = analisar();
    t('horas diferentes: propõe, com as horas de hoje e um botão por hora', botoes().map(b => b.textContent).join('|') === 'Trocar: Peq. Almoço|Trocar: Jantar'
      && /Amlodipina 5 mgPeq\. Almoço/.test(txt) && /Valsartan 160 mgJantar/.test(txt) && /Tomas a horas diferentes: confirme/.test(txt));
    win.applySwapCombo([900, 901], 'amlodipina + valsartan');
    t('horas diferentes: sem escolher a hora não troca (nunca copia a da primeira linha em silêncio)', G('medications').length === 2);
    const b = botoes()[1]; if (b) b.click();
    m = G('medications');
    t('horas diferentes: fica a hora escolhida, com as mesmas doses', m.length === 1 && m[0].doseTxt === '5 mg + 160 mg' && m[0].jantar === '1' && !m[0].peqAlmoco);
  }
  for (const [nome, a, b2] of [
    ['1x com 2x por dia', { peqAlmoco: '1', jantar: '1' }, { peqAlmoco: '1' }],
    ['1 + 1 com 2 de uma vez', { peqAlmoco: '1', jantar: '1' }, { deitar: '2' }],
    ['um em SOS', { peqAlmoco: '1' }, { sos: '1' }],
    ['um com SOS a mais', { peqAlmoco: '1' }, { jantar: '1', sos: '1' }],
    ['os dois semanais, a horas diferentes', { peqAlmoco: '1', freq: 'semanal' }, { jantar: '1', freq: 'semanal' }]]) {
    SET('medications', '[]'); add('amlodipina', '5 mg', a); add('valsartan', '160 mg', b2);
    const txt = analisar(); const n = botoes().length;
    win.applySwapCombo([900, 901], 'amlodipina + valsartan', 900);
    t('tomas que não são iguais (' + nome + '): explica e não troca', /as tomas são diferentes/.test(txt) && n === 0 && G('medications').length === 2);
  }
  SET('medications', '[]'); add('metformina', '1000 mg', { almoco: '1' }); add('sitagliptina', '100 mg', { almoco: '1' }); analisar();
  t('uma associação de libertação prolongada não substitui comprimidos normais', botoes().length === 0);
  // meios comprimidos e libertação retardada
  for (const [nome, x, y] of [['à mesma hora', { peqAlmoco: '0.5' }, { peqAlmoco: '0.5' }], ['a horas diferentes', { peqAlmoco: '0,5' }, { deitar: '0.5' }], ['1,5 por toma', { peqAlmoco: '1.5' }, { peqAlmoco: '1.5' }]]) {
    SET('medications', '[]'); add('ramipril', '5 mg', x); add('bisoprolol', '5 mg', y);
    const txt = analisar(), n = botoes().length;
    win.applySwapCombo([900, 901], 'ramipril + bisoprolol', 900); win.applySwapCombos([900, 901], ['ramipril + bisoprolol']);
    t('tomas que não são inteiras (' + nome + '): explica e não troca (Risoram é uma cápsula)', /não são de unidades inteiras/.test(txt) && n === 0 && G('medications').length === 2);
  }
  SET('medications', '[]'); add('ramipril', '5 mg', { peqAlmoco: '1' }); add('bisoprolol', '5 mg', { peqAlmoco: '1' }); analisar();
  t('ramipril 5 + bisoprolol 5 inteiros: continua a propor', botoes().length > 0);
  SET('medications', '[]'); add('naproxeno', '500 mg', { peqAlmoco: '1' }); add('esomeprazol', '20 mg', { peqAlmoco: '1' }); analisar();
  t('naproxeno normal + esomeprazol gastrorresistente: não propõe a associação de libertação modificada', botoes().length === 0);
  SET('medications', '[]'); add('indapamida', '1.5 mg', { peqAlmoco: '1' }); add('amlodipina', '5 mg', { peqAlmoco: '1' }); analisar();
  t('indapamida de libertação prolongada + amlodipina: continua a propor', botoes().length > 0);
  SET('medications', '[]'); add('dutasterida', '0.5 mg', { almoco: '1' }); add('tansulosina', '0.4 mg', { deitar: '1' }); analisar();
  t('dutasterida ao almoço + tansulosina ao deitar: propõe a do almoço (RCM: depois de uma refeição)', botoes().map(b => b.textContent).join('|') === 'Trocar: Almoço');
  SET('medications', '[]'); add('amlodipina', '5 mg', { peqAlmoco: '1' }); add('valsartan', '160 mg', { peqAlmoco: '1', freq: 'alternados' });
  analisar(); t('frequências diferentes: não troca', botoes().length === 0);
  // duplicação com doses diferentes: avisa, mas não troca por outra dose
  SET('medications', '[]'); add('amlodipina + valsartan', '5 mg + 160 mg', { peqAlmoco: '1' }); add('amlodipina', '10 mg', { peqAlmoco: '1' });
  t('duplicação com doses diferentes: avisa e não propõe troca', /Princípio ativo repetido/i.test(analisar()) && botoes().length === 0);
  // todas as trocas propostas para muitos pares mantêm a dose (varre as associações da base)
  const erradas = win.eval(`(()=>{ const maus=[]; let vistas=0;
    COMBOS.forEach(([ck,info])=>{ const e=MEDS_BY_KEY.get(ck); if(!e||info.parts.length!==2) return;
      const p=info.parts.map(k=>MEDS_BY_KEY.get(k)); if(p.some(x=>!x)) return;
      const doses=x=>[...new Map(x.apres.map(a=>[a[2],a])).values()];
      doses(p[0]).forEach(a=>doses(p[1]).forEach(b=>{
        const pr=prescritoPorSubstancia([{key:info.parts[0],comp:p[0].comp,doseTxt:a[2],peqAlmoco:'1'},{key:info.parts[1],comp:p[1].comp,doseTxt:b[2],peqAlmoco:'1'}]);
        const i=apresentacaoIgual(ck,pr); if(!i) return; vistas++;
        const d=i.apres[2].split(' + '); if(!mesmaDose(d[0],a[2])||!mesmaDose(d[1],b[2])) maus.push(ck); })); });
    return vistas+'|'+maus.length; })()`);
  t('em todas as associações da base, a dose proposta é a prescrita (' + erradas + ')', /^[1-9]\d*\|0$/.test(erradas));
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19c-3. Associações com um fármaco equivalente (ASSOC_EQUIVALENTES)');
{
  SET('clinicalData', 'null');
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: false, dose: false, inter: false, price: true, combo: true, stopp: false };
  const M = { peqAlmoco: '1' }, N = { deitar: '1' };
  const guia = (...linhas) => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); linhas.forEach(([key, doseTxt, tomas], i) => {
    const e = G('MEDS_BY_KEY').get(key), a = escolher(key, doseTxt);
    G('medications').push(Object.assign({ id: 900 + i, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt, put: a[5],
      jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }, tomas)); }); };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return rc.textContent.replace(/\s+/g, ' '); };
  const botoesEq = () => [...rc.querySelectorAll('button')].filter(b => /applySwapCombo\(.*mg&?.*\)/.test(b.getAttribute('onclick') || '') && b.closest('.sev-info'));
  const nomes = () => win.associacoesEquivalentes().map(p => p.label);
  const losAml = [['losartan', '50 mg', M], ['amlodipina', '5 mg', M]];
  t('vem DESLIGADA', G('ASSOC_EQUIVALENTES') === false);
  guia(...losAml);
  t('desligada: não aparece nada, nem na FAQ, e a troca exata continua', !/equivalente|Valsartan 80/.test(analisar().replace(/[^]*Associações mais/, 'Associações mais')) && nomes().length === 0
    && /Losartan 50 mg \+ Amlodipina 5 mg/.test(rc.textContent) && !/ARA ou uma estatina equivalente/.test(G('FAQ_DATA').map(f => f.a).join()));
  const confirmOrig = win.confirm; let perguntas = [], resposta = false;
  win.confirm = (m) => { perguntas.push(m); return resposta; };
  win.applySwapCombo([900, 901], 'amlodipina + valsartan', null, '5 mg + 80 mg');
  t('desligada: nem chamando a troca diretamente a guia muda', G('medications').length === 2 && !perguntas.length);

  SET('ASSOC_EQUIVALENTES', 'true');
  guia(...losAml); let txt = analisar();
  t('ligada: losartan 50 + amlodipina 5 → com valsartan 80, a dizer o que muda e que não é garantido', nomes().includes('Amlodipina 5 mg + Valsartan 80 mg')
    && /Muda de Losartan 50 mg para Valsartan 80 mg/.test(txt) && /A equivalência de dose não é garantida/.test(txt));
  t('ligada: as trocas exatas vêm primeiro', txt.indexOf('Losartan 50 mg + Amlodipina 5 mg') > 0 && txt.indexOf('Losartan 50 mg + Amlodipina 5 mg') < txt.indexOf('Associações com um fármaco equivalente'));
  t('ligada: de início uma só por grupo de fármacos, e «Mostrar todas» abre o resto', botoesEq().length === 1 && nomes().length > 1 && (win.toggleAssocEquivShowAll(), botoesEq().length === nomes().length) && (win.toggleAssocEquivShowAll(), botoesEq().length === 1));
  const botao = botoesEq()[0]; botao && botao.click();
  t('ligada: pergunta antes de trocar; com «Cancelar» fica tudo igual', perguntas.length === 1 && /Muda de Losartan 50 mg para .*A equivalência de dose não é garantida/s.test(perguntas[0]) && G('medications').length === 2);
  resposta = true; win.applySwapCombo([900, 901], 'amlodipina + valsartan', null, '5 mg + 80 mg');
  let m = G('medications');
  t('ligada: com «OK» troca pelas doses propostas', m.length === 1 && m[0].key === 'amlodipina + valsartan' && m[0].doseTxt === '5 mg + 80 mg' && m[0].peqAlmoco === '1');
  guia(...losAml); win.applySwapCombo([900, 901], 'amlodipina + valsartan', null, '5 mg + 160 mg');
  t('ligada: uma dose que a tabela não dá não se troca', G('medications').length === 2);
  guia(['losartan', '50 mg', M], ['amlodipina', '5 mg', N]); analisar();
  win.applySwapCombo([900, 901], 'amlodipina + valsartan', null, '5 mg + 80 mg');
  t('ligada, a horas diferentes: sem escolher a hora não troca', G('medications').length === 2 && botoesEq().length === 2);
  win.applySwapCombo([900, 901], 'amlodipina + valsartan', 901, '5 mg + 80 mg'); m = G('medications');
  t('ligada, a horas diferentes: fica a hora escolhida', m.length === 1 && m[0].deitar === '1' && !m[0].peqAlmoco);
  for (const [nome, ...l] of [
    ['losartan 2x por dia', ['losartan', '50 mg', { peqAlmoco: '1', jantar: '1' }], ['amlodipina', '5 mg', { peqAlmoco: '1', jantar: '1' }]],
    ['meio comprimido', ['losartan', '50 mg', { peqAlmoco: '0.5' }], ['amlodipina', '5 mg', { peqAlmoco: '0.5' }]],
    ['SOS', ['losartan', '50 mg', { sos: '1' }], ['amlodipina', '5 mg', { sos: '1' }]],
    ['dias alternados', ['losartan', '50 mg', { peqAlmoco: '1', freq: 'alternados' }], ['amlodipina', '5 mg', { peqAlmoco: '1', freq: 'alternados' }]],
    ['classe sem tabela', ['bisoprolol', '5 mg', M], ['amlodipina', '5 mg', M]]]) {
    guia(...l); t('ligada: sem propostas (' + nome + ')', nomes().length === 0);
  }
  guia(['losartan', '50 mg', M], ['amlodipina', '5 mg', M], ['valsartan', '80 mg', M]);
  t('ligada: não muda para uma substância que já está na guia', !win.associacoesEquivalentes().some(p => p.trocas.some(x => /Valsartan|Losartan/.test(x.para))));
  guia(['atorvastatina', '20 mg', N], ['ezetimiba', '10 mg', N]);
  t('ligada: estatina + ezetimiba usa as linhas da tabela com ezetimiba (rosuvastatina 10, metade da atorvastatina)', nomes().includes('Rosuvastatina 10 mg + Ezetimiba 10 mg') && !nomes().includes('Rosuvastatina 5 mg + Ezetimiba 10 mg'));
  guia(['atorvastatina', '40 mg', N], ['ezetimiba', '10 mg', N], ['ciclosporina', '100 mg', M]);
  t('ligada: com ciclosporina na guia não propõe rosuvastatina nem sinvastatina + ezetimiba', !nomes().some(x => /Rosuvastatina|Sinvastatina/.test(x)));
  // varrimento: tudo o que se propõe está na tabela do próprio PEMPal
  let vistas = 0; const maus = [];
  const T = G('EQUIV_DOSE');
  for (const k of Object.keys(T).filter(k => !k.includes(' + '))) for (const outro of [['amlodipina', '5 mg'], ['hidroclorotiazida', '25 mg'], ['bisoprolol', '5 mg']]) {
    const [key, mg] = k.split('@'); const a = apresentacoes(key, d => win.mgPorUnidade(d) === +mg)[0];
    if (!a || !apresentacoes(...outro).length) continue;
    guia([key, a[2], M], [outro[0], outro[1], M]);
    win.associacoesEquivalentes().forEach(p => { vistas++;
      const i = p.linhas.findIndex(x => x.key === key), para = G('MEDS_BY_KEY').get(p.key).comp[i], d = win.mgPorUnidade(p.apres[2].split(' + ')[i]);
      if (p.trocas.length !== 1 || !T[k][1].some(([x, y]) => x === para && y === d) || !win.mesmaDose(p.apres[2].split(' + ')[1 - i], outro[1])) maus.push(k + ' → ' + p.label); });
  }
  t('ligada: todas as propostas estão na tabela de equivalências (' + vistas + ' vistas)' + maus.slice(0, 3).join('; '), vistas > 40 && !maus.length);
  SET('ASSOC_EQUIVALENTES', 'false');

  // Ezetimiba já na guia: «Trocar (+ Ezetimiba)» deixava-a repetida
  const equiv = () => { SET('equivShowAll', 'true'); analisar(); const l = [...rc.querySelectorAll('button')].filter(b => /\+ Ezetimiba/.test(b.textContent)); SET('equivShowAll', 'false'); return l; };
  guia(['atorvastatina', '40 mg', N], ['ezetimiba', '10 mg', N]);
  t('Equivalências: com a ezetimiba noutra linha não se propõe juntar outra', equiv().length === 0);
  guia(['atorvastatina', '40 mg', N]);
  t('Equivalências: sem ezetimiba na guia, «Trocar (+ Ezetimiba)» continua', equiv().length > 0);
  win.confirm = confirmOrig; SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19c-4. Associações: a hora do RCM, só em SOS e uma só relação atorvastatina/rosuvastatina');
{
  SET('clinicalData', 'null');
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: true, dose: false, inter: false, price: true, combo: true, stopp: false };
  const PA = { peqAlmoco: '1' }, JJ = { jejum: '1' }, AL = { almoco: '1' }, JT = { jantar: '1' }, DT = { deitar: '1' };
  const guia = (...linhas) => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); linhas.forEach(([key, doseTxt, tomas], i) => {
    const e = G('MEDS_BY_KEY').get(key), a = escolher(key, doseTxt);
    G('medications').push(Object.assign({ id: 900 + i, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt, put: a[5],
      jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }, tomas)); }); };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return rc.textContent.replace(/\s+/g, ' '); };
  const botoes = () => [...rc.querySelectorAll('button')].filter(b => /applySwapCombo/.test(b.getAttribute('onclick') || ''));
  const rotulos = (...l) => { guia(...l); analisar(); return botoes().map(b => b.textContent.trim()).join(' | '); };
  const G2P30 = (x, y) => [['glimepirida', '2 mg', x], ['pioglitazona', '30 mg', y]];

  t('glimepirida + pioglitazona, uma de manhã e outra ao deitar: só de manhã', rotulos(...G2P30(PA, DT)) === 'Trocar: Peq. Almoço');
  t('… e diz porquê, com as horas de hoje à vista', /Tomas a horas diferentes: confirme se podem ficar juntas\. RCM da associação: um pouco antes ou com a primeira refeição principal\./.test(rc.textContent) && /Deitar/.test(rc.textContent));
  win.applySwapCombo([900, 901], 'glimepirida + pioglitazona', 901);
  t('… nem chamando a troca diretamente fica ao deitar', G('medications').length === 2);
  t('glimepirida + pioglitazona, as duas ao deitar: propõe a hora do RCM em vez da de hoje', rotulos(...G2P30(DT, DT)) === 'Trocar: Peq. Almoço' && !/horas diferentes/.test(rc.textContent));
  t('… e sem escolher a hora não troca', (win.applySwapCombo([900, 901], 'glimepirida + pioglitazona'), G('medications').length === 2));
  { const b = botoes()[0]; if (b) b.click(); const m = G('medications');
    t('… o botão troca para o pequeno-almoço, com as mesmas doses', m.length === 1 && m[0].doseTxt === '2 mg + 30 mg' && m[0].peqAlmoco === '1' && !m[0].deitar); }
  t('glimepirida + pioglitazona, as duas ao pequeno-almoço: «Trocar» sem mais nada', rotulos(...G2P30(PA, PA)) === 'Trocar' && !/RCM da associação/.test(rc.textContent));
  t('sinvastatina + ezetimiba, as duas de manhã: jantar ou deitar', rotulos(['sinvastatina', '20 mg', PA], ['ezetimiba', '10 mg', PA]) === 'Trocar: Jantar | Trocar: Deitar' && /RCM da associação: à noite\./.test(rc.textContent));
  t('sinvastatina ao deitar + ezetimiba de manhã: só ao deitar', rotulos(['sinvastatina', '20 mg', DT], ['ezetimiba', '10 mg', PA]) === 'Trocar: Deitar');
  t('perindopril + amlodipina ao deitar: em jejum ou a hora de hoje (o RCM só diz «de preferência»)', rotulos(['perindopril', '5 mg', DT], ['amlodipina', '5 mg', DT]) === 'Trocar: Jejum | Trocar: Deitar' && /de preferência de manhã e antes de uma refeição/.test(rc.textContent));
  t('indapamida de manhã + amlodipina ao deitar: primeiro a de manhã', rotulos(['indapamida', '1.5 mg', PA], ['amlodipina', '5 mg', DT]) === 'Trocar: Peq. Almoço | Trocar: Deitar');
  t('duas horas que o RCM aceita: aparecem as duas, com o que diz o RCM', rotulos(['perindopril', '5 mg', JJ], ['amlodipina', '5 mg', PA]) === 'Trocar: Jejum | Trocar: Peq. Almoço' && /escolha a hora\. RCM da associação/.test(rc.textContent));
  t('onde o RCM não manda a hora fica como estava (losartan + amlodipina)', rotulos(['losartan', '50 mg', PA], ['amlodipina', '5 mg', DT]) === 'Trocar: Peq. Almoço | Trocar: Deitar' && !/RCM da associação/.test(rc.textContent)
    && rotulos(['losartan', '50 mg', DT], ['amlodipina', '5 mg', DT]) === 'Trocar');
  t('várias tomas por dia: primeiro as de hoje que o RCM prefere', rotulos(['metformina', '1000 mg', { peqAlmoco: '1', jantar: '1' }], ['vildagliptina', '50 mg', { jejum: '1', deitar: '1' }]) .split(' | ').map(x => x.split(': ')[1]).join(' | ') === 'Peq. Almoço/Jantar | Jejum/Deitar');
  t('várias tomas e nenhuma serve: as de hoje, com o que diz o RCM', rotulos(['metformina', '1000 mg', { jejum: '1', deitar: '1' }], ['vildagliptina', '50 mg', { jejum: '1', deitar: '1' }]) .endsWith(': Jejum/Deitar') && botoes().length === 1 && /RCM da associação: com a refeição ou logo a seguir/.test(rc.textContent));
  t('a reorganização mais barata não junta a uma hora que o RCM não aceita', (guia(...G2P30(DT, DT)), analisar(), !/Reorganização/.test(rc.textContent)) && (win.applySwapCombos([900, 901], ['glimepirida + pioglitazona']), G('medications').length === 2));
  t('uma associação que já está na guia, a outra hora, não se mexe sozinha', (guia(['perindopril + amlodipina', '5 mg + 5 mg', DT]), analisar(), G('medications')[0].deitar === '1' && botoes().length === 0));
  {
    const H = G('HORA_RCM'), campos = G('MED_TIME_FIELDS').map(x => x[0]);
    const maus = Object.entries(H).filter(([k, [txt, aceites, propor]]) => !G('MEDS_BY_KEY').has(k) || !G('COMBOS').some(c => c[0] === k) || !txt || !propor.length || !propor.every(f => aceites.includes(f)) || !aceites.every(f => campos.includes(f) && f !== 'sos')).map(x => x[0]);
    t('as horas do RCM: todas as associações existem na base e o que se propõe é aceite: ' + maus.join(', '), Object.keys(H).length === 36 && (!maus.length || !!process.env.GITHUB_ACTIONS));
  }

  // só em SOS
  const SOS = { sos: '1' };
  for (const [nome, ...l] of [['ibuprofeno + paracetamol', ['ibuprofeno', '200 mg', SOS], ['paracetamol', '500 mg', SOS]], ['losartan + amlodipina', ['losartan', '50 mg', SOS], ['amlodipina', '5 mg', SOS]]]) {
    t(`${nome}, só em SOS: não propõe e diz porquê`, rotulos(...l) === '' && /Não proponho a troca porque são tomados só em SOS/.test(rc.textContent) && !/Reorganização/.test(rc.textContent));
    win.applySwapCombo([900, 901], nome); win.applySwapCombos([900, 901], [nome]);
    t(`${nome}, só em SOS: nem chamando a troca diretamente a guia muda`, G('medications').length === 2);
  }
  t('os dois fixos e com SOS a mais: continua a propor', rotulos(['losartan', '50 mg', { peqAlmoco: '1', sos: '1' }], ['amlodipina', '5 mg', { peqAlmoco: '1', sos: '1' }]) === 'Trocar');
  guia(['tramadol + paracetamol', '37.5 mg + 325 mg', SOS], ['losartan', '50 mg', PA]);
  t('uma associação já prescrita em SOS continua a contar para a comparação de preços', !!win.custoIgual('tramadol + paracetamol', win.prescritoPorSubstancia(G('medications'))));

  // atorvastatina / rosuvastatina: a mesma relação com e sem ezetimiba
  {
    const E = G('EQUIV_DOSE'), rel = (k, para) => ((E[k] || ['', []])[1].find(x => x[0] === para) || [])[1];
    t('atorvastatina → rosuvastatina: metade da dose, com e sem ezetimiba', [10, 20, 40, 80].every(d => rel('atorvastatina@' + d, 'rosuvastatina') === d / 2 && rel(`atorvastatina + ezetimiba@${d}`, 'rosuvastatina + ezetimiba') === d / 2));
  }
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19c-5. Trocas: o que fica não muda, e nenhuma muda a libertação');
{
  SET('clinicalData', 'null');
  const rc = doc.getElementById('resultsContent'), M = G('MEDS_BY_KEY');
  const opts = { dup: true, dose: false, inter: false, price: true, combo: true, stopp: false };
  const lib = (f) => /libertação (prolongada|modificada)/i.test(f) ? 'LP' : /gastrorresist/i.test(f) ? 'GR' : 'N';
  // [chave, dose, libertação ou marca, resto da linha]
  const guia = (...linhas) => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); linhas.forEach(([key, doseTxt, qual, resto], i) => {
    const e = M.get(key), a = !qual ? escolher(key, doseTxt) : /^(N|LP|GR)$/.test(qual) ? escolher(key, doseTxt, 'oral', x => lib(x[1]) === qual) : escolher(key, doseTxt, 'qualquer', x => x[0] === qual);
    G('medications').push(Object.assign({ id: 900 + i, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt, put: a[5],
      jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', freq: '', notes: '' }, resto)); }); };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return G('lastAnalysisItems'); };
  const botao = (re) => [...rc.querySelectorAll('button')].find(b => re.test(b.getAttribute('onclick') || ''));
  const foto = (m) => JSON.stringify(m), linha = (k) => G('medications').filter(m => m.key === k);
  const preco = (m) => { const a = M.get(m.key).apres.find(x => x[0] === m.nome && x[1] === m.forma && x[2] === m.doseTxt && x[5] === m.put); return a[5] / parseInt(a[3].match(/\d+/)[0], 10); };
  const NILEMDO = [['acido bempedoico', '180 mg'], ['ezetimiba', '10 mg']], NUSTENDI = 'acido bempedoico + ezetimiba';

  // a reorganização
  guia(...NILEMDO, ['tacrolimus', '5 mg', 'Advagraf', { peqAlmoco: '', jejum: '1', notes: 'tomar em jejum' }]);
  let antes = foto(G('medications')[2]), obj = G('medications')[2];
  let plano = (analisar().find(i => i.plan) || {}).plan;
  { const b = botao(/applySwapCombos/); if (b) b.click(); }
  t('reorganização: o Advagraf com nota fica exatamente como estava, na mesma linha', !!plano && linha('tacrolimus').length === 1 && foto(linha('tacrolimus')[0]) === antes && linha('tacrolimus')[0] === obj && linha(NUSTENDI).length === 1 && G('medications').length === 2);
  t('… e o total mostrado é o do que fica na guia', !!plano && Math.abs(plano.newTotal - G('medications').reduce((s, m) => s + preco(m), 0)) < 1e-6 && Math.abs(plano.curTotal - plano.newTotal - plano.diff) < 1e-6);
  {
    const a = M.get('valsartan').apres.filter(x => x[2] === '160 mg' && x[5] > 0).sort((x, y) => y[5] / parseInt(y[3].match(/\d+/)[0], 10) - x[5] / parseInt(x[3].match(/\d+/)[0], 10))[0];
    guia(...NILEMDO, ['valsartan', '160 mg', a[0]]); plano = (analisar().find(i => i.plan) || {}).plan;
    { const b = botao(/applySwapCombos/); if (b) b.click(); }
    t('… também quando o que fica não é a marca mais barata', !!plano && linha('valsartan')[0].nome === a[0] && Math.abs(plano.newTotal - G('medications').reduce((s, m) => s + preco(m), 0)) < 1e-6);
  }
  {
    // varrimento: todas as substâncias da base, em cada dose e cada forma
    const maus = [], outraLib = new Set(); let vistas = 0, duas = 0;
    for (const [key, , comp, apres] of G('MEDS')) {
      if (comp.length > 1 || ['acido bempedoico', 'ezetimiba'].includes(key)) continue;
      const formas = new Map(); apres.forEach(a => formas.set(a[1] + '|' + a[2], a));
      for (const a of formas.values()) {
        guia(...NILEMDO); const l = { id: 990, key, dci: M.get(key).dci, comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', freq: '', notes: 'nota ' + key };
        G('medications').push(l); const f = foto(l);
        win.applySwapCombos([900, 901, 990], [NUSTENDI, key]); vistas++;
        if (linha(NUSTENDI).length === 1) duas++;
        if (linha(key).length !== 1 || lib(linha(key)[0].forma) !== lib(a[1])) outraLib.add(key + ' ' + a[2]);
        if (linha(key).length !== 1 || foto(linha(key)[0]) !== f) maus.push(key + ' ' + a[2] + ' ' + a[1]);
      }
    }
    t('reorganização: nenhuma muda a libertação: ' + outraLib.size + ' ' + [...outraLib].join('; '), !outraLib.size);
    t(`reorganização: nenhuma substância da base muda de apresentação nem perde a nota (${vistas}, ${duas} trocas): ` + maus.length + ' ' + maus.slice(0, 3).join('; '), vistas > 1000 && duas > 900 && !maus.length);
  }
  guia(...NILEMDO, ['quetiapina', '50 mg', 'LP', { notes: 'a' }], ['quetiapina', '200 mg', 'LP', { notes: 'b' }]);
  antes = foto(G('medications')); analisar();
  t('a mesma substância em duas linhas com doses diferentes: não reorganiza', !botao(/applySwapCombos/));
  win.applySwapCombos([900, 901, 902, 903], [NUSTENDI, 'quetiapina']);
  t('… nem chamando a troca diretamente se perde ou repete uma linha', foto(G('medications')) === antes);

  // desfazer uma associação
  const desfaz = (key, dose, qual) => { guia([key, dose, qual]); const e = G('COMBOS').find(c => c[0] === key)[1].parts; win.applySwapCombos([900], e);
    return G('medications').map(m => m.key === key ? 'fica' : m.key + ' ' + lib(m.forma)).join(' | '); };
  for (const [key, dose, qual, fim] of [
    ['felodipina + ramipril', '5 mg + 5 mg', 'LP', 'felodipina LP | ramipril N'],
    ['dutasterida + tansulosina', '0.5 mg + 0.4 mg', 'N', 'dutasterida N | tansulosina LP'],
    ['rosuvastatina + acido acetilsalicilico', '10 mg + 100 mg', 'N', 'rosuvastatina N | acido acetilsalicilico N'],
    ['bisoprolol + acido acetilsalicilico', '10 mg + 100 mg', 'N', 'bisoprolol N | acido acetilsalicilico N'],
    ['diclofenac + misoprostol', '50 mg + 0.2 mg', 'N', 'diclofenac GR | misoprostol N'],
    ['naproxeno + esomeprazol', '500 mg + 20 mg', 'LP', 'fica'],
    ['metformina + sitagliptina', '1000 mg + 100 mg', 'LP', 'fica']])
    { const r = desfaz(key, dose, qual); t(`desfazer ${key} (${qual}): ${fim}` + (r === fim ? '' : ' — ficou ' + r), r === fim); }

  // juntar
  const junta = (k, ...l) => { guia(...l); const n = analisar().filter(i => i.fix && i.fix.type === 'swapCombo' && i.fix.comboKey === k).length; win.applySwapCombo(l.map((x, i) => 900 + i), k); return n + '/' + linha(k).length; };
  t('AAS gastrorresistente + rosuvastatina: não propõe o Aspifox', junta('rosuvastatina + acido acetilsalicilico', ['rosuvastatina', '10 mg'], ['acido acetilsalicilico', '100 mg', 'GR']) === '0/0');
  t('AAS normal + rosuvastatina: continua a propor', junta('rosuvastatina + acido acetilsalicilico', ['rosuvastatina', '10 mg'], ['acido acetilsalicilico', '100 mg', 'N']) === '1/1');
  t('diclofenac 50 gastrorresistente + misoprostol: continua a propor o Arthrotec', junta('diclofenac + misoprostol', ['diclofenac', '50 mg', 'GR'], ['misoprostol', '0.2 mg']) === '1/1');
  t('diclofenac 50 normal + misoprostol: não propõe', junta('diclofenac + misoprostol', ['diclofenac', '50 mg', 'N'], ['misoprostol', '0.2 mg']) === '0/0');
  {
    // varrimento: em cada associação e dose, só uma combinação de libertações dos fármacos separados pode dar a troca
    const maus = [], voltas = []; let vistas = 0;
    for (const [ck, { parts }] of G('COMBOS')) {
      const e = M.get(ck); if (!e || !parts.every(p => M.has(p))) continue;
      for (const dose of new Set(e.apres.map(a => a[2]))) {
        const ds = dose.split(/\s*\+\s*/); if (ds.length !== parts.length) continue;
        const op = parts.map((p, i) => [...new Map(M.get(p).apres.filter(b => win.mesmaDose(b[2], ds[i])).map(b => [lib(b[1]), b])).values()]);
        if (op.some(o => !o.length)) continue;
        const aceites = new Map();
        op.reduce((l, o) => l.flatMap(c => o.map(x => [...c, x])), [[]]).forEach(c => {
          const r = win.apresentacaoIgual(ck, win.prescritoPorSubstancia(c.map((b, i) => ({ id: i, key: parts[i], comp: [parts[i]], nome: b[0], forma: b[1], doseTxt: b[2], peqAlmoco: '1' })))); vistas++;
          if (r) { const f = lib(r.apres[1]); aceites.set(f, (aceites.get(f) || new Set()).add(c.map(b => lib(b[1])).join('+'))); }
        });
        aceites.forEach((s, f) => { if (s.size > 1) maus.push(`${ck} ${dose} (${f}): ${[...s].join(' e ')}`); });
        // desfazer e voltar a juntar dá a mesma associação, com a mesma libertação
        for (const a of new Map(e.apres.filter(a => a[2] === dose).map(a => [lib(a[1]), a])).values()) {
          const p = win.prescritoPorSubstancia([{ id: 1, key: ck, comp: e.comp, nome: a[0], forma: a[1], doseTxt: dose, peqAlmoco: '1' }]), sos = parts.map(k => win.apresentacaoIgual(k, p));
          if (sos.some(x => !x)) continue;
          const r = win.apresentacaoIgual(ck, win.prescritoPorSubstancia(sos.map((x, i) => ({ id: i, key: parts[i], comp: [parts[i]], nome: x.apres[0], forma: x.apres[1], doseTxt: x.apres[2], peqAlmoco: '1' }))));
          if (!r || lib(r.apres[1]) !== lib(a[1])) voltas.push(ck + ' ' + dose);
        }
      }
    }
    t(`juntar: nenhuma associação serve para duas libertações diferentes (${vistas} vistas): ` + maus.length + ' ' + maus.slice(0, 3).join('; '), vistas > 150 && !maus.length);
    t('desfazer e voltar a juntar dá a mesma associação: ' + voltas.length + ' ' + voltas.slice(0, 3).join('; '), !voltas.length);
  }

  // duplicados (também chama applySwapCombos)
  const caro = (k, dose) => { const l = M.get(k).apres.filter(a => a[2] === dose && a[5] > 0); return l.sort((a, b) => b[5] / parseInt(b[3].match(/\d+/)[0], 10) - a[5] / parseInt(a[3].match(/\d+/)[0], 10))[0]; };
  const VAL = caro('valsartan', '160 mg')[0];
  guia(['amlodipina + valsartan', '5 mg + 160 mg'], ['valsartan', '160 mg', VAL, { notes: 'a minha nota' }]);
  antes = foto(G('medications')[1]);
  let dup = analisar().find(i => i.cat === 'dup' && i.fix && i.fix.type === 'swapCombos');
  t('duplicado: propõe', !!dup);
  if (dup && !dup.fix.addKeys.includes('valsartan')) t(`… mais barato sem a linha de ${VAL}: fica só a associação que já lá estava`, dup.fix.addKeys.join() === 'amlodipina + valsartan');
  win.applySwapCombos([900, 901], ['amlodipina', 'valsartan']);
  t('duplicado: a linha que fica não muda de marca nem perde a nota', linha('valsartan').length === 1 && foto(linha('valsartan')[0]) === antes && linha('amlodipina').length === 1 && G('medications').length === 2);
  guia(['valsartan', '160 mg', VAL, { notes: 'x' }], ['valsartan', '160 mg', VAL], ['amlodipina + valsartan', '5 mg + 160 mg']);
  antes = foto(G('medications')[0]); win.applySwapCombos([900, 901, 902], ['amlodipina', 'valsartan']);
  t('duplicado com a mesma substância em duas linhas: fica a primeira, uma só vez', linha('valsartan').length === 1 && foto(linha('valsartan')[0]) === antes && G('medications').length === 2);
  guia(['rosuvastatina + acido acetilsalicilico', '10 mg + 100 mg'], ['acido acetilsalicilico', '100 mg', 'GR']);
  dup = analisar().filter(i => i.cat === 'dup'); antes = foto(G('medications')); win.applySwapCombos([900, 901], ['rosuvastatina', 'acido acetilsalicilico']);
  t('duplicado com libertações diferentes: avisa, mas não troca', dup.length > 0 && !dup.some(i => i.fix && i.fix.type === 'swapCombos') && foto(G('medications')) === antes);
  {
    // o preço mostrado é o do que fica: varre as associações de dois com um dos fármacos também sozinho, na apresentação mais cara
    const maus = []; let vistas = 0;
    for (const [ck, { parts }] of G('COMBOS')) {
      const e = M.get(ck); if (!e || parts.length !== 2 || !parts.every(p => M.has(p))) continue;
      const c = escolher(ck, null, 'qualquer'), a = apresentacoes(parts[0], d => win.mesmaDose(d, c[2].split(/\s*\+\s*/)[0]), 'qualquer', b => b[5] > 0)[0]; if (!a) continue;
      guia([ck, c[2], c[0]], [parts[0], a[2], caro(parts[0], a[2])[0]]);
      const d = analisar().find(i => i.cat === 'dup' && i.fix && i.fix.type === 'swapCombos'); if (!d) continue;
      const txt = +(/≈([\d.,]+)\s*€\/dose/.exec(d.text) || [])[1].replace(',', '.');
      win.applySwapCombos(d.fix.removeIds, d.fix.addKeys);
      if (G('medications').some(m => !(m.put > 0))) continue;   // sem preço na base
      vistas++;
      const real = G('medications').reduce((s, m) => s + preco(m), 0);
      if (Math.abs(txt - real) > 0.0051) maus.push(`${ck}: ${txt} em vez de ${real.toFixed(2)}`);
    }
    t(`duplicados: o preço mostrado é o do que fica na guia (${vistas}): ` + maus.length + ' ' + maus.slice(0, 3).join('; '), vistas > 20 && !maus.length);
  }

  // equivalências: a linha troca de fármaco no lugar; a hora, a nota e o acompanhante ficam (só o ezetimiba entra ou sai, pela tabela das estatinas)
  {
    const maus = []; let vistas = 0;
    const deEquiv = new Set(Object.keys(G('EQUIV_DOSE')).map(k => k.split('@')[0]));
    const de = (k, a) => { const e = M.get(k), cc = e.comp.length > 1 ? e.comp : [k], ds = a[2].split(/\s*\+\s*/); return cc.slice(1).map((c, i) => c + ' ' + (win.mgPorUnidade(ds[i + 1]) ?? '')).filter(x => !/^ezetimiba/.test(x)).sort().join(); };
    for (const k of deEquiv) { const e = M.get(k); if (!e) continue;
      for (const a of new Map(e.apres.map(x => [lib(x[1]) + x[2], x])).values()) {
        const base = { id: 900, key: k, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '1', deitar: '', sos: '', freq: '', notes: 'n1' };
        const correr = () => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); G('medications').push({ ...base }); win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return G('lastAnalysisItems').filter(i => i.equiv).flatMap(i => i.equiv.rows); };
        for (const r of correr().filter(r => r.fix && r.fix.toKey)) {
          correr(); win.applySwapSubstanceDose([900], r.fix.toKey, r.fix.toDose); vistas++;
          const m = G('medications')[0], n = M.get(m.key).apres.find(x => x[0] === m.nome && x[2] === m.doseTxt);
          if (G('medications').length !== 1 || m.jantar !== '1' || m.notes !== 'n1' || de(k, a) !== de(m.key, n)) maus.push(`${k} ${a[2]} → ${m.key} ${m.doseTxt}`);
        }
      } }
    t(`equivalências: a hora, a nota e o acompanhante ficam (${vistas} trocas): ` + maus.length + ' ' + maus.slice(0, 3).join('; '), vistas > 100 && !maus.length);
  }
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19c-6. Trocas: as notas juntam-se; «de preferência» e regras por número de tomas');
{
  SET('clinicalData', 'null');
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: true, dose: false, inter: false, price: true, combo: true, stopp: false };
  const PA = { peqAlmoco: '1' }, JT = { jantar: '1' }, DT = { deitar: '1' }, PJ = { peqAlmoco: '1', jantar: '1' }, JD = { jejum: '1', deitar: '1' };
  const guia = (...linhas) => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); linhas.forEach(([key, doseTxt, tomas, notes], i) => {
    const e = G('MEDS_BY_KEY').get(key), a = escolher(key, doseTxt);
    G('medications').push(Object.assign({ id: 900 + i, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt, put: a[5],
      jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', freq: '', notes: notes || '' }, tomas)); }); };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return rc.textContent.replace(/\s+/g, ' '); };
  const botoes = () => [...rc.querySelectorAll('button')].filter(b => /applySwapCombo/.test(b.getAttribute('onclick') || ''));
  const notas = () => G('medications').map(m => m.key + ': ' + m.notes).join(' | ');
  const AV = (a, b, ta, tb) => guia(['amlodipina', '5 mg', ta || PA, a], ['valsartan', '160 mg', tb || PA, b]);
  const trocar = (h) => { win.applySwapCombo([900, 901], 'amlodipina + valsartan', h); return notas(); };

  AV('vigiar edemas', 'medir a tensão');
  t('associação: ficam as duas notas', trocar() === 'amlodipina + valsartan: vigiar edemas; medir a tensão');
  AV('medir a tensão', ' medir a tensão ');
  t('… iguais não se repetem', trocar() === 'amlodipina + valsartan: medir a tensão');
  AV('Vigiar edemas dos tornozelos.', 'Vigiar a tensão.');
  t('… o ponto da primeira sai antes do «;»; o da última fica', trocar() === 'amlodipina + valsartan: Vigiar edemas dos tornozelos; Vigiar a tensão.');
  AV('Ver depois...', 'medir a tensão');
  t('… as reticências ficam', trocar() === 'amlodipina + valsartan: Ver depois...; medir a tensão');
  AV('', 'medir a tensão');
  t('… só uma tem nota', trocar() === 'amlodipina + valsartan: medir a tensão');
  AV('', '');
  t('… nenhuma tem nota', trocar() === 'amlodipina + valsartan: ');
  AV('n1', 'n2', PA, DT); analisar();
  t('… e também ao escolher a hora', trocar(901) === 'amlodipina + valsartan: n1; n2' && G('medications')[0].deitar === '1');

  // diferença de preço que daria «0,00 €»: custo idêntico. Preços postos aqui, para não dependerem da base do dia
  { const E = G('MEDS_BY_KEY'), ap = ['amlodipina', 'valsartan', 'amlodipina + valsartan'].map((k) => E.get(k).apres), guardado = ap.map((l) => JSON.stringify(l));
    const unidades = (a) => win.unitsFromEmb(a[3]) || 1, comDif = (dif) => { ap.forEach((l, i) => l.forEach((a) => { a[5] = (i === 2 ? 0.2 + dif : 0.1) * unidades(a); })); AV('', ''); return analisar(); };
    const igual = [0.004, -0.004, 0].map(comDif), cara = comDif(0.02), barata = comDif(-0.02);
    ap.forEach((l, i) => l.forEach((a, j) => { a[5] = JSON.parse(guardado[i])[j][5]; }));
    t('associação: diferença de preço abaixo de um cêntimo é «custo idêntico»', igual.every((x) => /Associações com custo idêntico .*valsartan.* custo idêntico Trocar/i.test(x) && !/Associações mais (caras|baratas)|(Mais cara|Poupa) 0,00 €/i.test(x)));
    t('… a partir de um cêntimo, continua a dizer quanto', /Mais cara 0,02/.test(cara) && /Poupa 0,02/.test(barata)); }

  // reorganização: junta as notas do que troca; a do que fica não muda
  guia(['acido bempedoico', '180 mg', PA, 'n1'], ['ezetimiba', '10 mg', PA, 'n2'], ['tacrolimus', '5 mg', PA, 'n3']);
  win.applySwapCombos([900, 901, 902], ['acido bempedoico + ezetimiba', 'tacrolimus']);
  t('reorganização: junta as notas do que troca e não mexe na do que fica', notas() === 'tacrolimus: n3 | acido bempedoico + ezetimiba: n1; n2');
  guia(['amlodipina + valsartan', '5 mg + 160 mg', PA, 'n1']); win.applySwapCombos([900], ['amlodipina', 'valsartan']);
  t('desfazer uma associação: a nota fica nas duas linhas', notas() === 'amlodipina: n1 | valsartan: n1');
  guia(['amlodipina + valsartan', '5 mg + 160 mg', PA, 'n1'], ['valsartan', '160 mg', PA, 'n2']); win.applySwapCombos([900, 901], ['amlodipina + valsartan']);
  t('duplicado: a nota da linha que sai junta-se à que fica', notas() === 'amlodipina + valsartan: n1; n2');
  guia(['amlodipina + valsartan', '5 mg + 160 mg', PA, 'n1'], ['valsartan', '160 mg', PA, 'n2']); win.applySwapCombos([900, 901], ['amlodipina', 'valsartan']);
  t('duplicado: a linha que fica não muda se a nota já passa para a nova', notas() === 'valsartan: n2 | amlodipina: n1');

  // no ecrã e na impressão, sempre como texto
  AV('<img src=x onerror="window.__mau=1">', '<b>n2</b>'); trocar(); win.renderTable();
  { const ecra = doc.getElementById('medsTableBody'), papel = doc.getElementById('printTable');
    t('as notas juntas aparecem como texto', [ecra, papel].every(x => !x.querySelector('img, b') && x.textContent.includes('<b>n2</b>')) && !win.__mau); }
  // notas compridas: as duas juntas passam dos 260; editar a linha não as corta
  { const a = 'a'.repeat(250), b = 'b'.repeat(250); AV(a, b); trocar(); win.renderTable();
    win.editMed(G('medications')[0].id); win.saveNewMedication();
    t('notas juntas com mais de 260 letras: editar a linha não as corta', G('medications')[0].notes === a + '; ' + b);
    win.clearAddForm(); const el = doc.getElementById('formMedNotes'); el.value = 'c'.repeat(300); win.refreshNoteCounters();
    t('… e uma nota nova continua com o limite de 260', el.value.length === 260 && el.maxLength === 260); win.clearAddForm(); }

  // regras que mudam com o número de tomas
  const H = G('HORA_RCM'), serve = win.eval('horaServe'), hor = win.horarioDe;
  const ver = (...l) => { guia(...l); const txt = analisar(); return botoes().map(b => b.textContent.trim()).join(' | ') + ((/RCM da associação: [^.]*\./.exec(txt) || [''])[0] ? ' — ' + /RCM da associação: ([^.]*)\./.exec(txt)[1] : ''); };
  const e = (nome, r, fim) => t(nome + ': ' + fim + (r === fim ? '' : ' (deu: ' + r + ')'), r === fim);
  const GM = (x) => [['glibenclamida', '2.5 mg', x], ['metformina', '500 mg', x]];
  e('glibenclamida + metformina, 2 por dia às refeições', ver(...GM(PJ)), 'Trocar');
  win.applySwapCombo([900, 901], 'glibenclamida + metformina');
  t('… e fica com as 2 tomas', G('medications').length === 1 && G('medications')[0].peqAlmoco === '1' && G('medications')[0].jantar === '1');
  e('glibenclamida + metformina, 2 por dia fora das refeições', ver(...GM(JD)), 'Trocar: Jejum/Deitar — às refeições');
  e('glibenclamida + metformina, 1 por dia ao deitar', ver(...GM(DT)), 'Trocar: Peq. Almoço — ao pequeno-almoço');
  t('glibenclamida + metformina e captopril + hidroclorotiazida: a reorganização aceita 2 por dia e recusa 1 ao deitar', ['glibenclamida + metformina', 'captopril + hidroclorotiazida'].every(k => serve(k, hor(PJ)) && serve(k, hor(PA)) && !serve(k, hor(DT))));
  t('captopril + hidroclorotiazida: com 2 por dia não há regra', serve('captopril + hidroclorotiazida', hor(JD)) && !serve('glibenclamida + metformina', hor(JD)));

  // «de preferência»: a frase di-lo e a hora de hoje também fica à escolha
  const PI = (x, y) => [['perindopril', '5 mg', x], ['amlodipina', '5 mg', y]];
  e('perindopril + amlodipina ao deitar', ver(...PI(DT, DT)), 'Trocar: Jejum | Trocar: Deitar — de preferência de manhã e antes de uma refeição');
  { const b = botoes()[1]; if (b) b.click(); const m = G('medications'); t('… e o botão «Deitar» deixa ficar ao deitar', m.length === 1 && m[0].deitar === '1' && !m[0].jejum && m[0].doseTxt === '5 mg + 5 mg'); }
  e('indapamida de manhã + amlodipina ao deitar', ver(['indapamida', '1.5 mg', PA], ['amlodipina', '5 mg', DT]), 'Trocar: Peq. Almoço | Trocar: Deitar — de preferência de manhã');
  e('ramipril + hidroclorotiazida ao jantar', ver(['ramipril', '5 mg', JT], ['hidroclorotiazida', '25 mg', JT]), 'Trocar: Peq. Almoço | Trocar: Jantar — geralmente de manhã');
  e('enalapril + lercanidipina ao deitar (antes de uma refeição é obrigatório)', ver(['enalapril', '20 mg', DT], ['lercanidipina', '10 mg', DT]), 'Trocar: Jejum — pelo menos 15 minutos antes de uma refeição, de preferência de manhã');
  e('enalapril + lercanidipina ao jantar', ver(['enalapril', '20 mg', JT], ['lercanidipina', '10 mg', JT]), 'Trocar: Jejum | Trocar: Jantar — pelo menos 15 minutos antes de uma refeição, de preferência de manhã');
  e('bisoprolol + perindopril ao deitar: aqui o RCM manda', ver(['bisoprolol', '5 mg', DT], ['perindopril', '5 mg', DT]), 'Trocar: Jejum — de manhã, antes de uma refeição');
  // as que faltavam
  t('as que faltavam: pravastatina + fenofibrato ao jantar; ácido alendrónico + colecalciferol e naproxeno + esomeprazol em jejum', H['pravastatina + fenofibrato'][1].join() === 'jantar' && ['acido alendronico + colecalciferol', 'naproxeno + esomeprazol'].every(k => H[k][1].join() === 'jejum'));
  t('… e as da metformina às refeições', ['dapagliflozina + metformina', 'empagliflozina + metformina', 'metformina + canagliflozina', 'metformina + linagliptina'].every(k => H[k][0] === 'às refeições' && serve(k, hor(PJ)) && !serve(k, hor(DT))));
  t('só quem o RCM põe «de preferência» deixa ficar a hora de hoje', Object.entries(H).every(([, r]) => /de preferência|geralmente|pode reduzir/.test(r[0]) === !!(r[3] && r[3].podem)));
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19c-7. Trocas: nunca entre vias diferentes');
{
  SET('clinicalData', 'null');
  const rc = doc.getElementById('resultsContent'), M = G('MEDS_BY_KEY');
  const opts = { dup: true, dose: false, inter: false, price: true, combo: true, stopp: false };
  // a via de cada forma, escrita aqui à parte para conferir a do programa
  const VIA = (f) => /implante/i.test(f) ? 'implante' : /intrauterino/i.test(f) ? 'útero' : /retal|supositório/i.test(f) ? 'reto' : /vaginal|óvulo/i.test(f) ? 'vagina' : /colírio|oftálmic/i.test(f) ? 'olhos'
    : /auricular/i.test(f) ? 'ouvidos' : /nasal|nasais/i.test(f) ? 'nariz' : /inalação/i.test(f) ? 'inalada' : /injetável|perfusão/i.test(f) ? 'injetada' : /sublingual|película bucal/i.test(f) ? 'sublingual'
    : /bucal|dental|dentífrica|gargarejar|lavagem da boca|pastilha|goma|chupar/i.test(f) ? 'boca' : /intestinal/i.test(f) ? 'intestino' : /transdérmic/i.test(f) ? 'adesivo'
    : /comprimido|cápsula|orais|oral|xarope|granulado/i.test(f) ? 'engolida' : /creme|pomada|gel|cutâne|champô|espuma|verniz|emplastro|penso/i.test(f) ? 'pele' : '?';
  const linha = (id, key, a, resto) => Object.assign({ id, key, dci: M.get(key).dci, comp: M.get(key).comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '1', deitar: '', sos: '', freq: '', notes: '' }, resto);
  const ap = (key, dose, v) => escolher(key, dose, 'qualquer', a => VIA(a[1]) === v);
  const guia = (...l) => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); l.forEach(([key, dose, v, resto], i) => { const a = ap(key, dose, v); G('medications').push(linha(900 + i, key, a, resto)); }); };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return G('lastAnalysisItems'); };
  const foto = () => JSON.stringify(G('medications')), trocas = (l) => l.filter(i => i.fix && /^swapCombos?$/.test(i.fix.type));
  const formas = [...new Set(G('MEDS').flatMap(m => m[3].map(a => a[1])))];

  { const sem = formas.filter(f => VIA(f) === '?'); t('todas as formas da base têm via: ' + sem.join('; '), !sem.length || !!process.env.GITHUB_ACTIONS); }
  if (win.eval('typeof via') === 'function') {
    const de = new Map(); formas.forEach(f => { const k = VIA(f); de.set(k, (de.get(k) || new Set()).add(win.eval('via')(f))); });
    const maus = [...de].filter(([, s]) => s.size > 1).map(([k]) => k);
    t(`a via do programa é a mesma, forma a forma (${formas.length} formas, ${de.size} vias): ` + maus.join(', '), !maus.length && new Set([...de.values()].map(s => [...s][0])).size === de.size);
  } else t('a via do programa é a mesma, forma a forma', false);

  // asma com rinite: o nasal não se mexe
  {
    const ck = 'fluticasona + salmeterol', [f, s] = ck.split(' + ');
    const nasal = escolher(f, null, 'qualquer', a => a[0] === 'Flutaide' && VIA(a[1]) === 'nariz'), seretaide = escolher(ck, d => d.startsWith('50 '), 'qualquer', a => a[0] === 'Seretaide Inalador');
    t('a base tem o caso (Flutaide nasal 50 e Seretaide Inalador 50 + 25)', !!nasal && !!seretaide && VIA(nasal[1]) === 'nariz' && VIA(seretaide[1]) === 'inalada');
    SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); G('medications').push(linha(900, f, nasal, { notes: 'rinite' }), linha(901, ck, seretaide));
    let antes = foto(); const n = trocas(analisar()).length;
    t(`asma com rinite (${nasal[0]} + ${seretaide[0]}): nenhuma troca`, n === 0);
    win.applySwapCombos([900, 901], [ck]); win.applySwapCombos([900, 901], [f, s]);
    t('… nem chamando a troca diretamente se apaga o nasal', foto() === antes);
    const ser = apresentacoes(s, null, 'qualquer', a => VIA(a[1]) === 'inalada')[0];
    if (ser) { SET('medications', '[]'); G('medications').push(linha(900, f, nasal), linha(901, s, ser)); antes = foto(); const n2 = trocas(analisar()).length; win.applySwapCombo([900, 901], ck); t('fluticasona nasal + salmeterol inalado: não propõe o inalador dos dois', n2 === 0 && foto() === antes); }
  }

  // supositório e comprimido
  guia(['paracetamol', '500 mg', 'reto'], ['ibuprofeno', '200 mg', 'engolida']);
  { const n = trocas(analisar()).length, antes = foto(); win.applySwapCombo([900, 901], 'ibuprofeno + paracetamol', 900); t('supositório de paracetamol + ibuprofeno: não propõe o comprimido dos dois', n === 0 && foto() === antes); }
  guia(['paracetamol', '500 mg', 'engolida'], ['ibuprofeno', '200 mg', 'engolida']);
  t('os dois em comprimidos: continua a propor', trocas(analisar()).length > 0);
  // sem a forma escrita e com mais de uma via possível nessa dose: não se sabe, não se troca
  G('medications')[0].forma = ''; t('sem a forma escrita e com supositórios na mesma dose: não propõe', trocas(analisar()).length === 0);

  {
    // varrimento 1: juntar. Cada associação com todas as vias possíveis dos fármacos separados
    // varrimento 2: desfazer. varrimento 3: duplicados (a associação e um dos fármacos por outra via)
    const m1 = [], m2 = [], m3 = []; let n1 = 0, n2 = 0, n3 = 0, boas = 0;
    const p1 = (l) => win.prescritoPorSubstancia(l);
    for (const [ck, { parts }] of G('COMBOS')) {
      const e = M.get(ck); if (!e || !parts.every(p => M.has(p))) continue;
      for (const a of new Map(e.apres.map(x => [x[1] + x[2], x])).values()) {
        const ds = a[2].split(/\s*\+\s*/); if (ds.length !== parts.length) continue;
        const op = parts.map((p, i) => [...new Map(M.get(p).apres.filter(b => win.mesmaDose(b[2], ds[i])).map(b => [VIA(b[1]) + win.eval('libertacao')(b[1]), b])).values()]);
        const r2 = parts.map(p => win.apresentacaoIgual(p, p1([linha(1, ck, a)]))); 
        if (r2.every(Boolean)) { n2++; if (r2.some(x => VIA(x.apres[1]) !== VIA(a[1]))) m2.push(`${ck} ${a[1]} → ${r2.map(x => x.apres[1]).join(' + ')}`); }
        parts.forEach((p, i) => op[i].filter(b => VIA(b[1]) !== VIA(a[1])).forEach(b => { n3++; const pr = p1([linha(1, ck, a), linha(2, p, b)]); if (win.apresentacaoIgual(ck, pr) || win.apresentacaoIgual(p, pr)) m3.push(`${ck} ${a[1]} e ${p} ${b[1]}`); }));
        if (op.some(o => !o.length)) continue;
        op.reduce((l, o) => l.flatMap(c => o.map(x => [...c, x])), [[]]).forEach(c => {
          const r = win.apresentacaoIgual(ck, p1(c.map((b, i) => linha(i, parts[i], b)))); n1++; if (!r) return; boas++;
          if (c.some(b => VIA(b[1]) !== VIA(r.apres[1]))) m1.push(`${c.map(b => b[1]).join(' + ')} → ${ck} ${r.apres[1]}`);
        });
      }
    }
    t(`juntar nunca muda a via (${n1} vistas, ${boas} propostas): ${m1.length} ` + m1.slice(0, 4).join('; '), n1 > 200 && boas > 150 && !m1.length);
    t(`desfazer nunca muda a via (${n2}): ${m2.length} ` + m2.slice(0, 4).join('; '), n2 > 150 && !m2.length);
    t(`duplicados: a mesma substância por outra via não se troca (${n3}): ${m3.length} ` + m3.slice(0, 4).join('; '), n3 > 10 && !m3.length);
  }
  {
    const E = G('EQUIV_DOSE'), k = new Set(Object.entries(E).flatMap(([a, r]) => [a.split('@')[0], ...r[1].map(x => x[0])]));
    const outras = [...k].filter(x => M.has(x)).flatMap(x => M.get(x).apres.filter(a => VIA(a[1]) !== 'engolida').map(a => x + ' ' + a[1]));
    t(`equivalências: todos os fármacos da tabela se tomam pela boca (${k.size}): ` + outras.join('; '), k.size > 15 && !outras.length);
  }
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()');
}

secao('19d-3. Estatinas não recomendadas, rosuvastatina 40 e efeito anticolinérgico');
{
  SET('clinicalData', 'null');
  const M = G('MEDS_BY_KEY');
  let opts = { dup: false, dose: false, inter: false, price: true, combo: false, stopp: false };
  const linha = (id, key, doseTxt) => { const e = M.get(key), a = escolher(key, doseTxt);
    return { id, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', freq: '', notes: '' }; };
  const analisar = (idoso) => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(!!idoso, opts); return G('lastAnalysisItems'); };
  const estatinas = G('MEDS').filter(m => m[2].some(c => /statina$/.test(c) && c !== 'nistatina')).flatMap(m => [...new Set(m[3].map(a => a[2]))].map(d => [m[0], d]));
  const cache = new Map();
  const propostas = (outro) => { if (!cache.has(outro)) cache.set(outro, estatinas.filter(([k]) => !outro || !k.split(' + ').some(x => outro.split(' + ').includes(x))).flatMap(([k, d]) => {
    SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); G('medications').push(linha(700, k, d)); if (outro) G('medications').push(linha(701, outro));
    return analisar().filter(i => i.equiv).flatMap(i => i.equiv.rows.map(r => r.label)); })); return cache.get(outro); };
  const doses = (outro, est, eze) => [...new Set(propostas(outro).filter(l => !eze || /ezetimiba/i.test(l)).map(l => new RegExp('(?:^|[ +])' + est + ' ([\\d.,]+)', 'i').exec(l)).filter(Boolean).map(x => +x[1].replace(',', '.')))].sort((a, b) => a - b);
  const FIB = ['bezafibrato', 'fenofibrato'];
  for (const [est, ate, ...outros] of [
    ['pitavastatina', 0, 'claritromicina', 'azitromicina', 'espiramicina'],
    ['atorvastatina', 0, 'itraconazol'],
    ['atorvastatina', 10, 'claritromicina'],
    ['sinvastatina', 0, 'voxilaprevir'], ['lovastatina', 0, 'voxilaprevir'], ['fluvastatina', 0, 'voxilaprevir'], ['pitavastatina', 0, 'voxilaprevir'],
    ['pravastatina', 0, ...FIB],
    ['sinvastatina', 0, ...FIB, 'eze'], ['atorvastatina', 0, ...FIB, 'eze']]) {
    const eze = outros[outros.length - 1] === 'eze' && !!outros.pop();
    for (const c of outros) {
      const k = M.has(c) ? c : [...M.keys()].find(x => x.split(' + ').includes(c)); if (!k) { t(c + ': não está na base', !!process.env.GITHUB_ACTIONS); continue; }
      const sem = doses('', est, eze), com = doses(k, est, eze);
      t(`${est}${eze ? ' + ezetimiba' : ''} com ${k}: ${ate ? 'só até ' + ate + ' mg' : 'nunca'} (sem ele ${sem.join('/')}; com ele ${com.join('/') || 'nenhuma'})`, sem.some(d => d > ate) && com.every(d => d <= ate) && (!ate || com.length > 0));
    }
  }
  t('eritromicina pela boca e gemfibrozil também (não há à venda cá)', (() => { const L = G('ESTATINA_LIMITES'), trava = (e, c) => L.some(l => l[0] === e && l[1] === 0 && l[2].test(c)); return trava('pitavastatina', 'eritromicina') && ['pravastatina', 'sinvastatina + ezetimiba', 'atorvastatina + ezetimiba'].every(e => trava(e, 'gemfibrozil') && trava(e, 'ciprofibrato')); })());
  { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); const c = escolher('azitromicina', null, /colírio/i);
    G('medications').push(linha(700, 'atorvastatina', '20 mg'), Object.assign(linha(701, 'azitromicina'), { nome: c[0], forma: c[1], doseTxt: c[2], put: c[5] }));
    t('azitromicina em colírio não conta', analisar().filter(i => i.equiv).flatMap(i => i.equiv.rows).some(r => /^Pitavastatina/.test(r.label))); }
  t('atorvastatina sozinha com fenofibrato continua a aparecer', doses('fenofibrato', 'atorvastatina').length > 0);

  // rosuvastatina 40
  t('rosuvastatina 40 nunca se propõe (sozinha: ' + doses('', 'rosuvastatina').join('/') + ')', doses('', 'rosuvastatina').join() === '5,10,20' && [...cache.keys()].every(k => !doses(k, 'rosuvastatina').includes(40)));
  opts = { ...opts, combo: true, dup: true };
  const rosu = () => { SET('removedByAnalysis', 'new Set()'); SET('medications', '[]'); };
  rosu(); G('medications').push(linha(700, 'rosuvastatina', '40 mg'));
  { const f = JSON.stringify(G('medications')); analisar(); t('quem já toma rosuvastatina 40 não é tocado', JSON.stringify(G('medications')) === f); }
  const R40 = 'rosuvastatina + ezetimiba', tem40 = M.has(R40) && M.get(R40).apres.some(a => a[2] === '40 mg + 10 mg');
  if (tem40) { rosu(); G('medications').push(linha(700, 'rosuvastatina', '40 mg'), linha(701, 'ezetimiba', '10 mg')); const i = analisar().filter(x => x.fix && x.fix.type === 'swapCombo' && x.fix.comboKey === R40);
    win.applySwapCombo([700, 701], R40); t('rosuvastatina 40 + ezetimiba 10 separadas: a associação com as mesmas doses continua a propor-se', i.length === 1 && G('medications').length === 1 && G('medications')[0].doseTxt === '40 mg + 10 mg'); }
  else t('não há rosuvastatina 40 + ezetimiba na base', !!process.env.GITHUB_ACTIONS || !tem40);
  rosu(); G('medications').push(linha(700, 'pravastatina + fenofibrato')); { const f = JSON.stringify(G('medications')); analisar(); t('quem já toma pravastatina + fenofibrato não é tocado', JSON.stringify(G('medications')) === f); }

  // efeito anticolinérgico
  const novos = [['clorodiazepoxido + brometo de clidinio', 'brometo de clidinio', /clid[ií]nio/i], ['imipramina', 'imipramina', /imipramina/i], ['clomipramina', 'clomipramina', /clomipramina/i]];
  t('clidínio, imipramina e clomipramina estão na lista', novos.every(([, c]) => G('DRUG_CLASSES')['Fármacos com efeito anticolinérgico'].includes(c)));
  opts = { dup: true, dose: false, inter: false, price: false, combo: false, stopp: true };
  const stopp = (dx, ...ks) => { rosu(); ks.forEach((k, i) => G('medications').push(linha(700 + i, k))); SET('clinicalData', dx ? JSON.stringify({ idade: 80, dx, duracoes: {} }) : 'null'); const r = analisar(true); SET('clinicalData', 'null'); return r; };
  for (const [k, , re] of novos) { if (!M.has(k)) { console.log('  (sem ' + k + ' na base)'); continue; }
    const so = stopp({}, k), dem = stopp({ demencia: true }, k), dois = stopp(null, k, 'oxibutinina');
    t(`${k}: com demência, STOPP D14`, dem.some(i => /STOPP D14/.test(i.title) && re.test(i.text)));
    t(`${k} + oxibutinina: STOPP M1, com os dois`, dois.some(i => /STOPP M1/.test(i.title) && /^2 /.test(i.text) && re.test(i.text) && /oxibutinina/i.test(i.text)));
    t(`${k} sozinho, sem demência: nem M1 nem D14`, !so.some(i => /STOPP (M1|D14)/.test(i.title)));
    t(`${k}: nenhum aviso repetido`, [dem, dois].every(l => { const x = l.map(i => i.title + i.text); return new Set(x).size === x.length; })); }
  t('os antimuscarínicos inalados não entram na lista', !G('DRUG_CLASSES')['Fármacos com efeito anticolinérgico'].some(c => /aclidinio|umeclidinio|tiotropio|glicopirronio/.test(c)));
  SET('medications', '[]'); SET('removedByAnalysis', 'new Set()'); SET('clinicalData', 'null');
}

secao('19d-4. Estatinas com ezetimiba: os degraus');
{
  const E = G('EQUIV_DOSE'), EZ = ' + ezetimiba';
  const DEG = [['atorvastatina@40', 'rosuvastatina@20', `sinvastatina${EZ}@20`],
    ['atorvastatina@80', 'rosuvastatina@40', `sinvastatina${EZ}@40`, `atorvastatina${EZ}@10`, `rosuvastatina${EZ}@5`, `pitavastatina${EZ}@2`],
    [`atorvastatina${EZ}@20`, `rosuvastatina${EZ}@10`, `pitavastatina${EZ}@4`],
    [`atorvastatina${EZ}@40`, `rosuvastatina${EZ}@20`], [`atorvastatina${EZ}@80`, `rosuvastatina${EZ}@40`]];
  for (const d of DEG) t(d.join(' = ').replace(/@/g, ' '), d.every(k => E[k] && E[k][1].map(x => x.join('@')).sort().join() === d.filter(x => x !== k).sort().join()));
  const nos = DEG.flat(), baixos = { 'atorvastatina@10': 'pitavastatina@2,rosuvastatina@5,sinvastatina@40', 'atorvastatina@20': `pitavastatina@4,rosuvastatina@10,sinvastatina${EZ}@10`, 'fluvastatina@40': 'lovastatina@20,pravastatina@20,sinvastatina@10', 'fluvastatina@80': 'pitavastatina@1,pravastatina@40,sinvastatina@20' };
  t('os degraus mais baixos ficaram como estavam', Object.entries(baixos).every(([k, v]) => E[k][1].map(x => x.join('@')).sort().join() === v));
  t('todas as doses com ezetimiba da tabela estão num degrau', Object.keys(E).filter(k => k.includes(EZ)).every(k => nos.includes(k) || k === `sinvastatina${EZ}@10`));
  // a redução do LDL de cada dose, pela ferramenta «Estatinas»: dentro de um degrau, no máximo 5 pontos de diferença
  const F = G('FC_ESTATINAS'), eze = F.associados.find(a => a.chave === 'ezetimiba').reducao;
  const red = (k) => { const [s, mg] = k.split('@'), r = F.estatinas.find(e => e.nome.toLowerCase() === s.replace(EZ, '')).doses.find(d => d[0] === +mg)[1]; return s.includes(EZ) ? 100 * (1 - (1 - r / 100) * (1 - eze / 100)) : r; };
  const LIM = [[48, 49], [52, 55], [57, 60], [60, 61], [64, 66]];
  t('a redução do LDL de cada dose bate com a do degrau: ' + DEG.map(d => d.map(k => Math.round(red(k))).join('/')).join(' · '), DEG.every((d, i) => d.every(k => Math.round(red(k)) >= LIM[i][0] && Math.round(red(k)) <= LIM[i][1])));
  t('a nota de um fármaco passa para o Ajudante PEM até às 1000 letras', (() => { const antes = G('medications'); SET('medications', '[]'); G('medications').push({ id: 1, key: 'metformina', dci: 'Metformina', comp: ['metformina'], nome: 'x', forma: 'Comprimido', doseTxt: '1000 mg', peqAlmoco: '1', notes: 'a'.repeat(1200) });
    const n = JSON.parse(win.listaParaAPem().split('\n')[1]).medicamentos[0].notas.length; SET('medications', '[]'); return n === 1000; })());
}

secao('22b. Equivalência de opioides e troca de antidepressivos');
{
  const T = G('FC_TABELAS'), R = G('FC_REGUA'), S = G('FC_TROCAS').pares, $ = (id) => doc.getElementById(id), limpo = (x) => x.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), ler = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const NOMES = { fcOpiView: 'Equivalência de opioides', fcAntView: 'Troca de antidepressivos' };
  SET('medications', '[]'); const guiaAntes = JSON.stringify(G('medications')) + $('resultsContent').innerHTML;
  Object.keys(NOMES).forEach((v) => win.showView(v));
  t('estão as duas no menu «Ferramentas»', Object.values(NOMES).every((n) => [...doc.querySelectorAll('#toolsMenu a')].some((a) => a.textContent.trim() === n)));
  t('abre uma de cada vez', (win.showView('fcAntView'), !$('fcAntView').classList.contains('hidden') && ['fcOpiView', 'guideContentView', 'fcEstView'].every((x) => $(x).classList.contains('hidden'))));

  // os dados: na página estão os ficheiros de tools/ferramentas, e só com o que o ecrã usa
  t('a página tem os mesmos dados que tools/ferramentas', [['tabelas', T], ['opioides', R], ['antidepressivos', G('FC_TROCAS')]].every(([f, d]) => igual(d, ler(path.join(__dirname, 'tools/ferramentas', f + '.json')))));
  { const soTem = (o, ...c) => Object.keys(o).every((k) => c.includes(k));
    t('os dados não trazem campos internos', soTem(T, 'fontes', 'opioides', 'antidepressivos') && soTem(R, 'morfina', 'linhas') && soTem(G('FC_TROCAS'), 'pares')
      && R.linhas.every((l) => soTem(l, 'farmaco', 'unidade', 'maximo', 'valores') && l.valores.length === R.morfina.length)
      && S.every((p) => soTem(p, 'de', 'para', 'acao', 'texto', 'espera', 'dose_inicial', 'aviso_rcm', 'nota', 'fontes') && (!p.aviso_rcm || soTem(p.aviso_rcm, 'gravidade', 'texto')))); }
  { const usadas = new Set((JSON.stringify([T.opioides, T.antidepressivos, R, S]).match(/"f(?:ontes)?":\[[^\]]*\]/g) || []).flatMap((x) => JSON.parse(x.slice(x.indexOf('[')))));
    t('todas as fontes citadas existem, e nenhuma está a mais ' + [...usadas].filter((k) => !T.fontes[k]).join(), igual([...usadas].sort(), Object.keys(T.fontes).sort())); }
  t('os valores só do RCM espanhol dizem «RCM espanhol»', Object.values(T.fontes).every((f) => !/cima\.aemps/.test(f.url) || /RCM espanhol/.test(f.curto)));
  t('não se cita o Medikamio nem o mymedfarma', !/medikamio|mymedfarma/i.test(html));
  // a tabela das benzodiazepinas foi retirada; a classe e os critérios STOPP da análise da guia ficam
  t('a equivalência entre benzodiazepinas saiu toda: menu, página, dados, fontes e perguntas', !$('fcBzdView') && !/equival[^.]{0,20}benzodiazepinas|benzo\.org\.uk|cbip\.be|10 mg de diazepam/i.test(html)
    && !/benzodiazep|diazepam/i.test(JSON.stringify([T, R, S]) + $('toolsMenu').textContent));

  // opioides: uma só tabela; cada casa do ecrã, desdobrada pelas colunas que ocupa, contra os dados e contra a folha do autor
  const opi = $('fcOpiView'), P = R.morfina, tabela = opi.querySelector('table'), linhasOpi = () => [...opi.querySelectorAll('.fce-ln')];
  const casas = (tr) => [...tr.querySelectorAll('td')].flatMap((c) => Array(c.colSpan).fill(c.classList.contains('fce-max') ? 'max' : limpo(c.textContent)));
  const linha = (nome) => casas(linhasOpi().find((tr) => limpo(tr.querySelector('th').textContent).startsWith(nome)));
  t('opioides: uma só tabela, com a morfina em cima por ordem e uma linha por fármaco', opi.querySelectorAll('table').length === 1 && igual([...tabela.querySelectorAll('thead th')].slice(1).map((x) => +x.textContent), P) && P.every((p, i) => !i || p > P[i - 1])
    && igual(linhasOpi().map((tr) => limpo(tr.querySelector('th').firstChild.textContent)), ['Oxicodona', 'Hidromorfona', 'Tapentadol', 'Tramadol', 'Tramadol injetável', 'Codeína', 'Morfina subcutânea', 'Morfina endovenosa', 'Buprenorfina, adesivo', 'Fentanilo, adesivo']));
  t('opioides: as casas são as dos dados', linhasOpi().every((tr, k) => igual(casas(tr), R.linhas[k].valores.map((v) => (v === null ? '' : String(v).replace('.', ','))))));
  { const rep = (v, n) => Array(n).fill(v), de = (x) => x.split(' ').map((v) => (v === '.' ? '' : v));   // escritos à mão, para um engano no ficheiro não passar
    const certo = { 'Oxicodona': de('5 10 15 20 25 30 35 40 45 50 55 60 65 70 75 80 85 90 100'), 'Hidromorfona': de('. 4 . 8 . 12 . 16 . 20 . 24 . 28 . 32 . 36 40'), 'Tapentadol': de('. 50 . 100 . 150 . 200 . 250 . 300 . 350 . 400 . 450 500'),
      'Tramadol mg': [...de('50 100 150 200 250 300 350 400'), ...rep('max', 11)], 'Tramadol injetável': [...de('. . 100 . . 200 . . 300 . . 400'), ...rep('max', 7)], 'Codeína': ['', '200', ...rep('max', 17)],
      'Morfina subcutânea': de('. 10 . 20 . 30 . 40 . 50 . 60 . 70 . 80 . . 100'), 'Morfina endovenosa': de('. . 10 . . 20 . . 30 . . 40 . . 50 . . 60 .'),
      'Buprenorfina': [...rep('', 6), ...rep('35', 4), ...rep('52,5', 5), ...rep('70', 4)], 'Fentanilo': [...rep('', 3), ...rep('12,5', 3), ...rep('25', 6), ...rep('50', 7)] };
    const maus = Object.keys(certo).filter((k) => !igual(linha(k), certo[k]));
    t('opioides: os valores são os da folha do autor ' + maus.join(), !maus.length && Object.keys(certo).length === R.linhas.length);
    // casa vazia: usa-se o valor à esquerda, que tem de ser o maior que não passa a dose de morfina
    const esquerda = (nome, mg) => { let j = P.indexOf(mg); while (j >= 0 && linha(nome)[j] === '') j--; return j < 0 ? null : linha(nome)[j]; };
    t('opioides: o valor da esquerda de uma casa vazia', esquerda('Hidromorfona', 110) === '20' && esquerda('Tapentadol', 90) === '200' && esquerda('Tramadol injetável', 110) === '300' && esquerda('Morfina endovenosa', 200) === '60' && esquerda('Morfina subcutânea', 180) === '80' && esquerda('Fentanilo', 30) === null && esquerda('Buprenorfina', 60) === null
      && R.linhas.every((l) => { const n = l.valores.filter((v) => typeof v === 'number'); return n.every((v, i) => !i || v >= n[i - 1]); })); }
  { const max = { Tramadol: 400, 'Tramadol injetável': 400, 'Codeína': 240, Tapentadol: 500 };
    t('opioides: as casas acima do máximo são cinzentas, com o máximo escrito na linha', R.linhas.every((l) => { const m = max[l.farmaco], tem = l.valores.includes('max'); return m ? l.maximo === m && l.valores.every((v) => typeof v !== 'number' || v <= m) : !tem; })
      && [...opi.querySelectorAll('.fce-max')].length === 3 && [...opi.querySelectorAll('.fce-max')].every((c) => c.getAttribute('aria-label') === 'acima do máximo' && !c.textContent)); }
  // no telemóvel: as colunas à vista cabem inteiras e a tabela para sempre no início de uma, até à última
  { const larg = G('fcOpiLargura'), n = P.length, regra = (s) => (html.split('@media (max-width:1100px){')[1].split('@media')[0].split(s + ' {')[1] || '').split('}')[0];
    t('opioides: ao deslizar, nenhuma coluna fica a meio', Array.from({ length: 900 }, (_, i) => i + 200).every((w) => { const c = (larg(w) - 150) / n, vistas = (w - 150) / c, falta = (larg(w) - w) / c;
      return c >= 45 && Math.abs(vistas - Math.round(vistas)) < 1e-6 && Math.abs(falta - Math.round(falta)) < 1e-6 && falta > -1e-6; }));
    t('opioides: a tabela para no início de uma coluna e o número do adesivo fica preso dos dois lados', /scroll-snap-type:x mandatory; scroll-padding-left:150px/.test(regra('.fce-rolo')) && /width:var\(--larg,/.test(regra('.fce-rg'))
      && /scroll-snap-align:start/.test(regra('.fce-rg thead th:not(:first-child)')) && /position:sticky; left:150px; right:0;/.test(regra('.fce-rg td span')) && /width:150px/.test(regra('.fce-c1'))); }
  { const notas = T.opioides.notas.map((x) => x.t + ' ' + x.v), detalhes = [...opi.querySelectorAll('details')], tem = (r) => notas.some((x) => r.test(x));
    t('opioides: à vista fica uma só linha de aviso, por cima da tabela', limpo(opi.querySelector('.fce-cab p').textContent) === 'Doses por dia (24 h) aproximadamente iguais. Só para consulta. Ao trocar de opioide, reduzir a dose 25 a 50%. Não usar para sair dos adesivos.' && !opi.querySelector('.fce-smp'));
    t('opioides: nas linhas só o nome, a unidade e o máximo', linhasOpi().every((tr, k) => { const l = R.linhas[k]; return limpo(tr.querySelector('th').textContent).replace(/ /g, '') === `${l.farmaco}${l.unidade}${l.maximo ? `máx.${l.maximo}${l.unidade}` : ''}`.replace(/ /g, ''); }));
    t('opioides: «Notas» e «Fontes» fechadas, com as notas dos dados', igual(detalhes.map((d) => d.querySelector('summary').textContent), ['Notas', 'Fontes']) && detalhes.every((d) => !d.open) && igual([...detalhes[0].querySelectorAll('li')].map((x) => limpo(x.textContent)), notas));
    t('opioides: o que saiu de cima e das linhas está nas Notas', [/casa vazia ou entre dois valores, usar o valor à esquerda; se não houver, não usar\. Casa cinzenta: acima do máximo\./, /^Reduzir 50% ou mais: para a morfina, ou se idoso, frágil, dose alta/, /^Adesivo de fentanilo: .*Aos 70, 80 e 130 mg de morfina, ou vindo da oxicodona ou hidromorfona: o adesivo abaixo \(mínimo 12,5\)/, /^Sair do adesivo de fentanilo: o RCM não permite/, /^Adesivo de buprenorfina: .*O de 70 não é para começar/, /^Sair do adesivo de buprenorfina: não usar estes valores\. Esperar 24 h/, /^Codeína: só para passar para a morfina/, /^Resgate, por toma: .*1\/10 a 1\/6 da dose diária já reduzida e convertida em morfina oral/, /com naloxona, paracetamol ou dexcetoprofeno, contar só o opioide/, /^Metadona: sem número/].every(tem));
    t('opioides: quem procurar o nome antigo encontra-o na pergunta frequente', /Rotação de opioides.*régua/.test(G('FAQ_DATA').find((x) => x.vista === 'fcOpiView').a) && !/Rotação de opioides/.test($('toolsMenu').textContent + opi.textContent));
    const g = T.opioides.grupos_de_fontes;
    t('opioides: as fontes do folheto à parte das outras, e os RCM não estão nas do folheto', g.length === 2 && g[0].titulo === 'A maior parte dos valores vem de um folheto impresso, sem autor identificado, que cita:' && g[1].titulo === 'Avisos e restantes valores:' && g[0].f.every((k) => !/RCM/.test(T.fontes[k].curto)) && ['escDor', 'spsEq'].every((k) => g[1].f.includes(k) && T.fontes[k].para === 'codeína')
      && igual([...detalhes[1].querySelectorAll('ul')].map((u) => u.children.length), g.map((x) => x.f.length))); }

  // antidepressivos: os pares todos, escolhidos no ecrã
  const ant = $('fcAntView'), res = $('fcAntRes'), lista = (n) => [...ant.querySelectorAll(`[name=fcAnt${n}]`)], farm = [...new Set(S.map((p) => p.de))];
  const escolher = (n, v) => { const x = lista(n).find((i) => i.value === v); x.checked = true; x.dispatchEvent(new win.Event('change')); };
  t('antidepressivos: 23 nomes em cada lista, por ordem alfabética', [1, 2].every((n) => igual(lista(n).map((i) => i.value), [...farm].sort((a, b) => a.localeCompare(b, 'pt')))) && farm.length === 23);
  t('antidepressivos: antes de escolher, não há nenhuma regra à vista', limpo(res.textContent) === 'Escolha um nome em cada lista.');
  escolher(1, 'citalopram'); t('antidepressivos: diz o que falta', limpo(res.textContent) === 'Falta escolher «Para».');
  const PROIBIDAS = /calculad|convers|converter|copiar|dose certa|\bsegur[oa]\b|não é um dispositivo/i, comPalavra = [];
  { const maus = [], sinais = { contraindicado: '', evitar: 'fce-ev', atencao: 'fce-at' }; let n = 0;
    const palavras = (x) => limpo(x).toLowerCase().replace(/[.:]/g, '');
    for (const p of S) {
      escolher(1, p.de); escolher(2, p.para); n++;
      if (PROIBIDAS.test(limpo(res.textContent))) comPalavra.push(`${p.de} para ${p.para}`);
      const tx = palavras(res.textContent), avisos = [...res.querySelectorAll('.fce-nun')], a = p.aviso_rcm, tem = (x) => !x || tx.includes(palavras(x));
      const frases = (x) => !x || x.split(/(?<=[.:])\s/).every(tem);
      if (!tx.includes(`de ${p.de} para ${p.para}`) || !frases(p.texto) || !tem(p.espera) || !tem(p.dose_inicial) || !frases(p.nota)
        || avisos.length !== (a ? 1 : 0) || (a && (!a.texto.split(/(?<=:)\s/).every((x) => palavras(avisos[0].textContent).includes(palavras(x))) || (avisos[0].className.replace('fce-nun', '').trim() !== sinais[a.gravidade])))
        || !igual([...res.querySelectorAll('.fce-fs a')].map((x) => x.getAttribute('href')), p.fontes.map((k) => T.fontes[k].url))
        || (p.acao === 'sem_regra') !== !!res.querySelector('.fce-sr')) maus.push(`${p.de} para ${p.para}`);
    }
    t(`antidepressivos: os ${n} pares mostram o texto, o intervalo, a dose, o aviso, a nota e as fontes dos dados ` + maus.slice(0, 3).join(', '), n === farm.length * (farm.length - 1) && !maus.length); }
  t('antidepressivos: nenhum par com «Nunca juntos» ou «Não juntar» manda juntar', S.every((p) => !p.aviso_rcm || !(p.aviso_rcm.gravidade === 'contraindicado' || /^(Nunca juntos|Não juntar)/.test(p.aviso_rcm.texto))
    || !/cruza|ao mesmo tempo|e juntar/i.test(p.texto) && !['cruzar', 'metade'].includes(p.acao)));
  { const maus = []; for (const a of ['citalopram', 'escitalopram']) for (const b of ['amitriptilina', 'nortriptilina', 'imipramina', 'dosulepina', 'clomipramina']) for (const [x, y] of [[a, b], [b, a]]) {
      escolher(1, x); escolher(2, y); const nun = res.querySelector('.fce-nun'), diz = nun ? limpo(nun.textContent) : '', acao = S.find((p) => p.de === x && p.para === y).acao;
      const certo = b === 'clomipramina' ? /^Nunca juntos.*contraindica/.test(diz) && nun.className === 'fce-nun'
        : diz === `O RCM do ${a} contraindica esta associação (intervalo QT). Ponderar um ECG.` && nun.classList.contains('fce-ev') && ['cruzar', 'metade'].includes(acao) && /juntar o novo|Troca cruzada/.test(res.querySelector('.fce-g').textContent);
      if (!certo) maus.push(x + ' ' + y); }
    t('antidepressivos: citalopram ou escitalopram com um tricíclico, nos dois sentidos: junta-se, com o aviso do RCM e do ECG a laranja; com a clomipramina, «Nunca juntos» ' + maus.join(', '), !maus.length); }
  { const maus = [], curtos = [['fluoxetina', 'clomipramina', 'O RCM da clomipramina', '2 a 3'], ['clomipramina', 'fluoxetina', 'O RCM da clomipramina', '2 a 3'],
      ...['mirtazapina', 'amitriptilina', 'nortriptilina', 'imipramina', 'clomipramina'].map((x) => [x, 'moclobemida', 'O RCM', '2']),
      ...['mirtazapina', 'dosulepina'].map((x) => ['moclobemida', x, 'O RCM da ' + x, '2']), ...['desvenlafaxina', 'trazodona'].map((x) => ['moclobemida', x, 'O folheto da ' + x, '2'])];
    for (const [x, y, quem, prazo] of curtos) { escolher(1, x); escolher(2, y); if (!limpo((res.querySelector('.fce-nun') || res).textContent).endsWith(`${quem} pede mais tempo: ${prazo} semanas.`)) maus.push(x + ' ' + y); }
    t('antidepressivos: os 11 pares com prazo mais curto do que o do RCM ou do folheto dizem quem pede mais tempo ' + maus.join(', '), curtos.length === 11 && !maus.length && S.filter((p) => /pede mais tempo/.test(JSON.stringify(p))).length === 11); }
  t('antidepressivos: onde as fontes discordam segue-se o Maudsley, e o ecrã e a pergunta dizem-no', S.every((p) => !/vale o RCM/i.test(JSON.stringify(p))) && limpo(ant.querySelector('.fce-cab').textContent).includes('Onde as fontes discordam, segue o Maudsley e não o RCM.')
    && limpo(ant.textContent).includes('Neste quadro, se as fontes discordarem, conta o prazo mais longo.') && G('FAQ_DATA').some((x) => x.vista === 'fcAntView' && /segue o Maudsley: há trocas que o RCM contraindica ou manda evitar, e outras em que pede mais tempo/.test(x.a)));
  escolher(1, 'mianserina'); escolher(2, 'sertralina');
  t('antidepressivos: sem regra não quer dizer que se possa trocar', limpo(res.textContent).includes('Não quer dizer que se possa trocar logo: veja o RCM dos dois.') && !/Uma forma de fazer a troca/.test(res.textContent));
  escolher(1, 'sertralina'); t('antidepressivos: o mesmo dos dois lados', /É o mesmo medicamento/.test(res.textContent));
  t('antidepressivos: no ecrã só está o par escolhido, e nenhuma grelha com todos', ant.querySelectorAll('.fce-par').length === 1 && ant.querySelectorAll('table').length === 1 && ant.querySelectorAll('tbody tr').length === T.antidepressivos.imao.linhas.length);
  { // no telemóvel, o clique chega antes da mudança: a lista tem de fechar logo à primeira
    const largura = win.innerWidth, rolar = win.Element.prototype.scrollIntoView, [s1, s2] = ant.querySelectorAll('.fce-ps'); win.innerWidth = 390; win.Element.prototype.scrollIntoView = () => {};
    const tocar = (n, v) => lista(n).find((i) => i.value === v).dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    tocar(1, 'fluoxetina'); const um = s1.classList.contains('fce-ok') && s1.querySelector('.fce-esc').textContent === 'Fluoxetina';
    tocar(2, 'moclobemida'); const dois = s2.classList.contains('fce-ok') && /De fluoxetina para moclobemida/.test(res.textContent) && doc.activeElement === res;
    s1.querySelector('.fce-mud').click(); const abre = !s1.classList.contains('fce-ok');
    tocar(1, 'fluoxetina'); t('antidepressivos: no telemóvel a lista fecha ao tocar, e «Mudar» volta a abri-la', um && dois && abre && s1.classList.contains('fce-ok'));
    win.innerWidth = largura; win.Element.prototype.scrollIntoView = rolar; }

  // fontes, avisos e licenças
  const txt = Object.fromEntries(Object.keys(NOMES).map((v) => [v, limpo($(v).textContent)])), sobre = limpo($('aboutView').textContent), leia = limpo(fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8'));
  for (const v of Object.keys(NOMES)) {
    t(`${NOMES[v]}: frases de baixo e lista das fontes`, txt[v].includes('não substitui o julgamento clínico. Verifique sempre os valores e confirme na fonte.') && txt[v].includes('Para médicos e outros profissionais de saúde; não se destina a doentes. Não tem marcação CE como dispositivo médico.')
      && txt[v].includes('Os folhetos portugueses foram lidos numa cópia pública, e não no Infomed: confirme no Infomed, pelo nome do medicamento.') && /Nenhuma destas entidades reviu ou aprova/.test(txt[v]) && (v === 'fcOpiView' || new RegExp(`Lista completa das fontes \\(${$(v).querySelectorAll('.fce-fim li').length}\\)`).test(txt[v])));
    t(`${NOMES[v]}: ligações por https, noutro separador`, [...$(v).querySelectorAll('a')].length > 10 && [...$(v).querySelectorAll('a')].every((a) => /^https:\/\//.test(a.href) && a.target === '_blank' && /noopener/.test(a.rel)));
    t(`${NOMES[v]}: o número não se separa da unidade`, !/\d (mg|µg|h|dias?|semanas?)(?![a-zç])/.test([...$(v).querySelectorAll('.fce-ln, .fce-pts, .fce-smp, .fce-res')].map((x) => x.textContent).join(' ')));
  }
  const LIVRO = /Taylor DM, Barnes TRE, Young AH\. \*?The Maudsley Prescribing Guidelines in Psychiatry\.\*? 14\.ª ed\. Wiley-Blackwell; 2021\. Tabela 3\.7, pp\. 338-341/, NOSSO = 'Os autores e a editora do livro e o NHS SPS não reviram nem aprovam esta página.', LICENCA = 'As regras da troca de antidepressivos não estão sob nenhuma licença Creative Commons. Os direitos sobre as obras citadas são dos seus titulares.';
  t('Maudsley e NHS SPS: citação e «não reviram nem aprovam», no ecrã, em «Sobre» e no README', [txt.fcAntView, sobre, leia].every((x) => LIVRO.test(x) && x.includes(NOSSO) && x.includes('© NHS Specialist Pharmacy Service')) && T.fontes.maudsley.url === 'https://www.maudsley-prescribing-guidelines.co.uk/');
  t('as regras da troca não estão sob licença Creative Commons: em «Sobre» e no README', [sobre, leia].every((x) => x.includes(LICENCA)));
  t('perguntas frequentes: dizem o que são', Object.values(NOMES).every((n) => G('FAQ_DATA').some((x) => x.q === `O que é a ${n}?` && /Não usa os dados da guia/.test(x.a))));
  for (const v of Object.keys(NOMES)) if (PROIBIDAS.test(txt[v].replace('há pouca informação sobre a dose certa', ''))) comPalavra.push(NOMES[v]);   // a frase do revisor clínico nega, não promete
  { const faq = G('FAQ_DATA').filter((x) => x.vista); faq.filter((x) => PROIBIDAS.test(x.q + ' ' + x.a)).forEach((x) => comPalavra.push(x.q));
    t('sem as palavras que não servem, nos dois ecrãs, nos pares todos e nas perguntas ' + comPalavra.slice(0, 3).join(', '), faq.length === 2 && !comPalavra.length); }
  t('abrir e usar as duas não mexe na guia', JSON.stringify(G('medications')) + $('resultsContent').innerHTML === guiaAntes);

  // interruptor «ligado» de cada ecrã
  for (const [v, chave] of [['fcOpiView', 'opioides'], ['fcAntView', 'antidepressivos']]) {
    const linha = html.split('\n').find((l) => /^\s*const FC_TABELAS = /.test(l)), dados = JSON.parse(JSON.stringify(T)); dados[chave].ligado = false;
    const erros = [], vc = new (require('jsdom').VirtualConsole)(); vc.on('jsdomError', (e) => erros.push(e.message));
    const w = new JSDOM(html.replace(linha, () => `const FC_TABELAS = ${require('./tools/json-para-script.js').jsonParaScript(dados)};`), { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.mgfmais.pt/pempal', virtualConsole: vc }).window;
    const outro = v === 'fcOpiView' ? 'fcAntView' : 'fcOpiView', menu = [...w.document.querySelectorAll('#toolsMenu a')].map((a) => a.textContent.trim());
    w.showView('faqView'); const faq = w.document.getElementById('faqContainer').textContent; w.showView(outro); w.showView('guideContentView');
    t(`«ligado: false» em ${chave}: sai o ecrã, o menu, a pergunta e o texto em «Sobre»; o outro fica ` + erros.slice(0, 1).join(), !erros.length && !w.document.getElementById(v) && menu.length === 4 && !menu.includes(NOMES[v]) && menu.includes(NOMES[outro])
      && !faq.includes(NOMES[v]) && faq.includes(NOMES[outro]) && !w.document.getElementById('aboutView').textContent.includes(NOMES[v]) && w.document.getElementById(outro).children.length > 0);
    w.close();
  }
  win.showView('guideContentView');
}

secao('16b4. Intervalos que a guia não tem: sem tomas e por confirmar, nunca diários');
{
  const ler = (txt) => win.eval(`splitMedList(${JSON.stringify(txt)}).flatMap(buildPendingItems)`);
  const mostra = (r) => r.map((x) => `${x.key || 'NR'} ${JSON.stringify(x.slots)} ${x.periodo || 'diaria'}`).join(' ## ');
  const semTomas = (r) => r.length === 1 && r[0].key === 'furosemida' && !Object.keys(r[0].slots).length && r[0].suggested && !win.listItemComplete(r[0]);
  const notaInteira = (r, f) => !r[0].notes || r[0].notes.includes(f) || f === 'dia sim';   // a frase toda ou nada: «de manhã», sozinho, enganava
  for (const f of ['trimestral', 'trimestralmente', 'bimestral', 'bimensal', 'bissemanal', 'trissemanal', 'quadrimestral', 'bienal', 'bianual', 'hebdomadário', 'quinzenal', 'quinzenalmente', 'todas as quinzenas',
    'por trimestre', '1x por trimestre', 'uma vez por trimestre', '2x por trimestre', '1x por bimestre', '1x por quadrimestre', '1x por ciclo', '1x por década', '2x por ano',
    'de 4 em 4 semanas', '4/4 semanas', 'cada 3 meses', 'a cada três meses', 'de três em três meses', 'de três em três dias', 'a cada dois dias', 'todos os 3 meses', 'todos os meses', 'cada 2 anos', 'de 2 em 2 anos', '5/5 anos',
    '3/6 dias', '3/6 meses', '2/5 dias', '1/3 dias', '21/7 dias', '3-6 dias', '3 a 6 dias', '3 em 4 dias', '3-3 dias', '10 dias por mês', '3 semanas por mês',
    'a cada 72 horas', 'cada 48 horas', '72 h', 'q72h', 'q3d', 'q8h', 'de oito em oito horas', 'de hora em hora', 'semana sim, semana não', 'semanas alternadas', 'dia sim', 'fim de semana', 'de vez em quando', 'de quando em quando', 'esporádico', 'ocasionalmente'])
    for (const linha of [`Furosemida 40 mg ${f} de manhã`, `Furosemida 40 mg 1 cp ao almoço ${f}`, `Furosemida 40 mg ao almoço, ${f}`, `Furosemida 40 mg, 1 comprimido, ${f}, ao jantar`]) {
      const r = ler(linha); t(`«${linha}»: um só medicamento, sem tomas e por confirmar` + (semTomas(r) && notaInteira(r, f) ? '' : `  (deu: ${mostra(r)} nota: ${r[0].notes})`), semTomas(r) && notaInteira(r, f));
    }
  // o que já se lia bem continua igual: o intervalo que a guia tem, a duração, a idade, a hora
  for (const [linha, certo] of [['Furosemida 40 mg ao almoço, dia sim, dia não', 'furosemida {"almoco":1} alternados'], ['Furosemida 40 mg 1/2 dias alternados', 'furosemida {"peqAlmoco":0.5} alternados'],
    ['Furosemida 40 mg todos os dias de manhã', 'furosemida {"peqAlmoco":1} diaria'], ['Furosemida 40 mg de manhã em cada dia', 'furosemida {"peqAlmoco":1} diaria'], ['Furosemida 40 mg ao almoço durante 2 anos', 'furosemida {"almoco":1} diaria'],
    ['Furosemida 40 mg ao almoço, 75 anos', 'furosemida {"almoco":1} diaria'], ['Furosemida 40 mg ao almoço, 12 meses', 'furosemida {"almoco":1} diaria'], ['Furosemida 40 mg ao almoço anual', 'furosemida {"almoco":1} anual'],
    ['Amoxicilina 500 mg 8/8h durante 5 a 7 dias', 'amoxicilina {"peqAlmoco":1,"almoco":1,"jantar":1} diaria'], ['Amoxicilina 500 mg 8/8h 5 a 7 dias', 'amoxicilina {"peqAlmoco":1,"almoco":1,"jantar":1} diaria'], ['Ibuprofeno 400 mg 1+1+1 3-5 dias', 'ibuprofeno {"peqAlmoco":1,"almoco":1,"jantar":1} diaria'],
    ['Rivastigmina 9,5 mg/24 h adesivo de manhã', 'rivastigmina {"peqAlmoco":1} diaria'], ['Trimetazidina 35 mg ao almoço', 'trimetazidina {"almoco":1} diaria'], ['Paracetamol 1000 mg toma única ao deitar', 'paracetamol {"deitar":1} diaria']]) {
    const r = mostra(ler(linha)); t(`«${linha}» → ${certo}` + (r === certo ? '' : `  (deu: ${r})`), r === certo);
  }
  // revisão de 30/12/2026: a frequência da análise não é a do medicamento
  for (const linha of ['Varfarina 5 mg ao jantar INR 3/3 dias', 'Levotiroxina 100 mcg de manhã (análises 6/6 meses)', 'Metformina 1000 mg 2x por dia HbA1c 6/6 meses', 'Levotiroxina 100 mcg de manhã TSH anual', 'Furosemida 40 mg de manhã consulta semestral',
    'Furosemida 40 mg de manhã função renal 6/6 meses', 'Furosemida 40 mg de manhã medir TA 2x por semana']) {
    const r = ler(linha); t(`«${linha}»: sem tomas e por confirmar  (${mostra(r)})`, r.length === 1 && r[0].entry && !Object.keys(r[0].slots).length && r[0].suggested && !win.listItemComplete(r[0]));
  }
  // intervalos com três algarismos, plurais e «2.ª feira»: nunca diários
  for (const f of ['de 180 em 180 dias', '180/180 dias', '120/120 dias', 'de 168 em 168 horas', '168/168 h', 'q2w', 'semestre', 'semanais', 'mensais', 'dia intercalado', 'em dias intercalares', '2.ª, 4.ª e 6.ª', '5 dias sim 2 não'])
    for (const linha of [`Furosemida 40 mg 1 cp ao almoço ${f}`, `Furosemida 40 mg ${f} de manhã`]) {
      const r = ler(linha); t(`«${linha}»: sem tomas e por confirmar, e a nota não perde o intervalo  (${mostra(r)} nota: ${r[0].notes})`, semTomas(r) && (!r[0].notes || r[0].notes.includes(f)));
    }
  t('«um mês sim, outro não» não deixa só «um mês» na nota', !ler('Furosemida 40 mg ao jantar, um mês sim outro não')[0].notes);
  for (const [linha, certo] of [['Denosumab 60 mg/1 ml de 6 em 6 meses ao almoço', 'denosumab {"almoco":1} semestral'], ['Metotrexato 2,5 mg 3 cp à 2.ª feira de manhã', 'metotrexato {"peqAlmoco":3} semanal'], ['Furosemida 40 mg 2.ª e 5.ª feira ao almoço', 'furosemida {"almoco":1} bissemanal'],
    ['Atorvastatina 20 mg cada 24h ao deitar', 'atorvastatina {"deitar":1} diaria'], ['Atorvastatina 20 mg a cada 24 horas ao deitar', 'atorvastatina {"deitar":1} diaria'], ['Amlodipina 5 mg de manhã para controlo da TA', 'amlodipina {"peqAlmoco":1} diaria'], ['Furosemida 40 mg de manhã rever em 6 meses', 'furosemida {"peqAlmoco":1} diaria']]) {
    const r = mostra(ler(linha)); t(`«${linha}» → ${certo}` + (r === certo ? '' : `  (deu: ${r})`), r === certo);
  }
  t('nenhum nome da base tem palavras de análises nem de intervalos', win.eval("typeof DE_ANALISE === 'undefined' ? -1 : MEDS.flatMap((x) => [x[1], ...x[3].map((a) => a[0])]).filter((n) => DE_ANALISE.test(normalizePt(n)) || /\\b(?:semestres?|intercala[a-z]*|semanais|quinzenais|mensais|semestrais|anuais)\\b/.test(normalizePt(n))).length") === 0);
  t('a nota guarda o intervalo como foi escrito', ler('Furosemida 40 mg trimestral ao almoço')[0].notes === 'trimestral ao almoço' && ler('Furosemida 40 mg 3/6 dias de manhã')[0].notes === '3/6 dias de manhã' && ler('Furosemida 40 mg quinzenalmente de manhã')[0].notes === 'quinzenalmente de manhã');
  t('sem «lookbehind» nas expressões: o Safari anterior ao 16.4 não abria a página', !/\(\?<[!=]/.test(html));
  t('nenhum nome da base se confunde com um intervalo', win.eval("(() => { const mau = []; MEDS.forEach((x) => [x[1], ...x[3].map((a) => a[0])].forEach((n) => { if (typeof INTERVALO_SEM_CAMPO === 'undefined' || INTERVALO_SEM_CAMPO.test(' ' + normalizePt(n) + ' ')) mau.push(n); })); return mau.length; })()") === 0);
}

secao('19e. Ordem dos medicamentos na guia (setas)');
{
  const alertOrig = win.alert; win.alert = () => {};
  const por = (...ks) => { SET('medications', '[]'); ks.forEach(([key, dose, mais], i) => { const e = G('MEDS_BY_KEY').get(key), a = escolher(key, dose);
    G('medications').push(Object.assign({ id: 71 + i, key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5], jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }, mais)); }); win.renderTable(); };
  const nomes = ['Metformina', 'Losartan', 'Paracetamol'];
  const ordemEm = (id) => [...doc.querySelectorAll('#' + id + ' tr')].map((r) => nomes.findIndex((n) => r.textContent.includes(n))).filter((i) => i >= 0).join('');
  const setas = (id) => [...doc.querySelectorAll('#medRow_' + id + ' .fc-ordem button')];
  por(['metformina', '1000 mg'], ['losartan', '50 mg'], ['paracetamol', '1000 mg', { freq: 'semanal', notes: 'NOTA' }]);
  t('cada medicamento tem duas setas: botões, com nome para quem não vê o ícone', [71, 72, 73].every((id) => setas(id).length === 2 && setas(id).every((b) => b.tagName === 'BUTTON' && b.type === 'button' && b.tabIndex === 0 && /^(Subir|Descer) \S/.test(b.getAttribute('aria-label') || ''))));
  t('o primeiro não sobe e o último não desce', [71, 72, 73].map((id) => setas(id).map((b) => (b.disabled ? 0 : 1)).join('')).join() === '01,11,10');
  if (setas(73).length === 2) {
    setas(73)[0].focus(); setas(73)[0].click();
    t('subir: muda no ecrã e no papel', ordemEm('medsTableBody') === '021' && ordemEm('printTable') === '021');
    t('o teclado fica na mesma seta do mesmo medicamento', doc.activeElement === setas(73)[0]);
    t('o medicamento leva consigo a frequência, a nota e as tomas', G('medications')[1].freq === 'semanal' && G('medications')[1].notes === 'NOTA' && G('medications')[1].peqAlmoco === '1');
    setas(73)[0].click();
    t('chegado ao cimo, o teclado passa para a seta de descer', ordemEm('medsTableBody') === '201' && doc.activeElement === setas(73)[1] && setas(73)[0].disabled);
    const guiaOrdem = () => G('medications').map((m) => nomes.indexOf(m.dci)).join('');
    const g = JSON.parse(JSON.stringify(win.serializeCurrentGuide()));
    const antes = Date.now(), copiado = JSON.parse(win.listaParaAPem().split('\n').slice(1).join('\n')), depois = Date.now();
    t('«Passar para a PEM» leva a hora a que se copiou («copiada», inteiro) e mais nada de novo', Number.isInteger(copiado.copiada) && copiado.copiada >= antes && copiado.copiada <= depois
      && Object.keys(copiado).sort().join() === 'copiada,medicamentos' && copiado.medicamentos.every((m) => Object.keys(m).join() === 'dci,nome,forma,dose,tomas,notas'));
    const pem = JSON.parse(win.listaParaAPem().split('\n').slice(1).join('\n')).medicamentos.map((m) => nomes.indexOf(m.dci)).join('');
    t('a ordem vai na guia guardada e na que passa para a PEM', g.meds.map((m) => nomes.indexOf(m.dci)).join('') === '201' && pem === '201');
    SET('medications', '[]'); win.loadGuideIntoTable(g);
    t('ao voltar a abrir, a ordem é a mesma', guiaOrdem() === '201' && ordemEm('medsTableBody') === '201' && ordemEm('printTable') === '201');
    const ids = G('medications').map((m) => m.id);
    setas(ids[2])[1].click(); win.moverMed(ids[0], -1); win.moverMed(ids[2], 1); win.moverMed(9999, 1);
    t('nas pontas, ou com um medicamento que já não está, nada muda nem se perde', guiaOrdem() === '201' && G('medications').length === 3);
    win.editMed(ids[0]); doc.getElementById('doseJantar').value = '2'; setas(ids[1])[1].click();
    t('mudar a ordem enquanto se edita não fecha nem apaga a edição', guiaOrdem() === '210' && doc.getElementById('medRow_' + ids[0]).nextElementSibling.id === 'editFormRow' && doc.getElementById('doseJantar').value === '2');
    win.saveNewMedication();
    t('e guarda-se no medicamento certo', G('medications')[0].dci === 'Paracetamol' && G('medications')[0].jantar === '2' && !G('medications')[1].jantar);
  } else t('as setas existem', false);
  por(['metformina', '1000 mg']);
  t('com um só medicamento não há setas', setas(71).length === 0);
  const antiga = { code: null, notes: '', meds: ['paracetamol', 'metformina', 'losartan'].map((key) => { const e = G('MEDS_BY_KEY').get(key), a = escolher(key); return { key, dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], peqAlmoco: '1' }; }) };
  win.loadGuideIntoTable(antiga);
  t('uma guia antiga abre pela ordem em que estava', ordemEm('medsTableBody') === '201');
  t('a FAQ diz que as setas mudam a ordem', /As setas mudam a ordem/.test(html));
  SET('medications', '[]'); win.renderTable(); win.alert = alertOrig;
}

secao('19d. Fármacos semanais, mensais e anuais (campo «freq»)');
{
  SET('clinicalData', 'null');
  const alertOrig = win.alert; win.alert = () => {};
  const rc = doc.getElementById('resultsContent');
  const opts = { dup: false, dose: true, inter: false, price: false, combo: false, stopp: false };
  const add = (key, doseTxt, tomas) => {
    const e = G('MEDS_BY_KEY').get(key);
    const a = escolher(key, doseTxt);
    G('medications').push(Object.assign({ id: G('medications').length + 1, key, dci: e.dci, comp: e.comp,
      nome: a[0], forma: a[1], doseTxt: a[2], put: a[5],
      jejum: '', peqAlmoco: '', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }, tomas));
  };
  const analisar = () => { win.eval('pendingAnalysisOptions = ' + JSON.stringify(opts)); win.runAnalysis(false, opts); return rc.textContent; };

  // «Adicionar lista»: 1x por semana/mês/ano vai para o campo; o resto continua nas notas
  const ler = (txt) => win.eval(`parseMedItem(${JSON.stringify(txt)})`);
  let p = ler('alendronato 70 mg semanal');
  t('lista: «semanal» → semanal, sem nota', p.periodo === 'semanal' && p.notes === '' && p.slots.peqAlmoco === 1 && p.suggested);
  p = ler('colecalciferol 22400 UI mensalmente ao almoço');
  t('lista: «mensalmente» → mensal, toma ao almoço', p.periodo === 'mensal' && p.notes === '' && p.slots.almoco === 1);
  p = ler('zoledronico 5 mg anual');
  t('lista: «anual» → anual', p.periodo === 'anual' && p.notes === '');
  p = ler('zoledronico 5 mg anualmente');
  t('lista: «anualmente» → anual', p.periodo === 'anual' && p.notes === '');
  p = ler('zoledronico 5 mg 1 vez por ano');
  t('lista: «1 vez por ano» → anual', p.periodo === 'anual' && p.notes === '');
  p = ler('metotrexato 2,5 mg 2x por semana');
  t('lista: «2x por semana» → 2x por semana (não é 1x por semana)', p.periodo === 'bissemanal' && p.notes === '');
  p = ler('varfarina 5 mg em dias alternados');
  t('lista: «dias alternados» → dias alternados', p.periodo === 'alternados' && p.notes === '');
  p = ler('alendronato 70 mg quinzenal');
  t('lista: «quinzenal» continua nas notas', p.periodo === '' && p.notes === 'de 15 em 15 dias');
  for (const [txt, freq] of [['fentanilo 25 mcg/h de 3 em 3 dias', 'tresdias'], ['fentanilo 25 mcg/h 3/3 dias', 'tresdias'], ['denosumab 60 mg de 6 em 6 meses', 'semestral'], ['denosumab 60 mg 6/6 meses', 'semestral'], ['denosumab 60 mg semestral', 'semestral']]) {
    p = ler(txt);
    t(`lista: «${txt}» → ${freq}, sem nota`, p.periodo === freq && p.notes === '' && p.slots.peqAlmoco === 1 && p.suggested);
  }
  // as duas frequências de 30/12/2026 fazem o caminho todo: revisão da lista, guia, papel, PEM, guardar, reabrir e editar
  for (const [linha, freq, texto, rotulo] of [['Fentanilo 25 mcg/h 1 adesivo de 3 em 3 dias ao deitar', 'tresdias', 'de 3 em 3 dias', 'De 3 em 3 dias'], ['Denosumab 60 mg/1 ml 6/6 meses ao almoço', 'semestral', 'de 6 em 6 meses', 'De 6 em 6 meses']]) {
    SET('medications', '[]'); SET('listPending', `splitMedList(${JSON.stringify(linha)}).flatMap(buildPendingItems)`); win.renderListReview();
    const s = doc.getElementById('lpFreq_0');
    t(`${texto}: a revisão da lista mostra «${rotulo}»`, !!s && s.value === freq && s.selectedOptions[0].textContent === rotulo);
    win.confirmListAdd();
    const m = G('medications')[0] || {};
    t(`${texto}: passa para a guia, para o ecrã e para o papel`, m.freq === freq && ['medsTableBody', 'printTable'].every((id) => doc.getElementById(id).textContent.split(texto).length === 2));
    t(`${texto}: vai no texto para a PEM`, win.tomasPorExtenso(m).endsWith(', ' + texto) && win.listaParaAPem().includes(texto));
    const guardada = win.limparGuia({ id: 'ensaio', ...JSON.parse(JSON.stringify(win.serializeCurrentGuide())) });
    win.loadGuideIntoTable(guardada);
    t(`${texto}: a guia guardada abre com a mesma frequência`, G('medications')[0].freq === freq && doc.getElementById('medsTableBody').textContent.includes(texto));
    win.editMed(G('medications')[0].id);
    const f = doc.getElementById('formFreq');
    t(`${texto}: o formulário tem a escolha e mostra-a ao editar`, f.value === freq && f.selectedOptions[0].textContent === rotulo);
    win.saveNewMedication();
    t(`${texto}: guardar a edição não a perde`, G('medications')[0].freq === freq);
  }
  t('as duas listas de «Frequência» têm as mesmas escolhas, e todas têm texto', (() => {
    SET('listPending', "splitMedList('Paracetamol 1000 mg ao jantar').flatMap(buildPendingItems)"); win.renderListReview();
    const o = (id) => [...doc.getElementById(id).options].map((x) => x.value + '=' + x.textContent).join('|');
    return o('formFreq') === o('lpFreq_0') && [...doc.getElementById('formFreq').options].slice(1).map((x) => x.value).join() === Object.keys(G('MED_FREQS')).join(); })());
  // da revisão para a guia: o campo passa
  SET('medications', '[]');
  const item = win.eval(`splitMedList("Estriol, [Ovestin], 1 mg/g, 1x por semana").flatMap(buildPendingItems)`)[0];
  win.eval('listPending = []'); G('listPending').push(item);
  t('revisão da lista mostra a escolha «Semanal»', (() => { win.renderListReview(); const s = doc.getElementById('lpFreq_0'); return !!s && s.value === 'semanal'; })());
  win.confirmListAdd();
  t('da lista para a guia: freq = semanal e nota vazia', G('medications').length === 1 && G('medications')[0].freq === 'semanal' && G('medications')[0].notes === '');

  // guardar e voltar a ler
  SET('medications', '[]');
  add('paracetamol', '1000 mg', { peqAlmoco: '1', freq: 'semanal' });
  add('paracetamol', '500 mg', { jantar: '1' });
  win.renderTable();
  const ecra = doc.getElementById('medsTableBody').textContent, papel = doc.getElementById('printTable').textContent;
  t('tabela no ecrã mostra «1x por semana»', /1x por semana/.test(ecra) && (ecra.match(/1x por/g) || []).length === 1);
  t('tabela de impressão mostra «1x por semana»', /1x por semana/.test(papel) && (papel.match(/1x por/g) || []).length === 1);
  {
    // Nota de um fármaco na impressão: dentro da célula do medicamento, sem linha à parte (a grelha partia-se)
    SET('medications', '[]');
    add('paracetamol', '1000 mg', { peqAlmoco: '1', notes: 'NOTA DE TESTE' });
    add('paracetamol', '500 mg', { jantar: '1' });
    win.renderTable();
    const linhas = [...doc.querySelectorAll('#printTable tbody tr')];
    t('impressão: uma linha por fármaco, todas com 8 células', linhas.length === 2 && linhas.every(r => r.cells.length === 8) && !doc.querySelector('#printTable td[colspan]'));
    t('impressão: a nota está na célula do medicamento', linhas[0].cells[0].textContent.includes('NOTA DE TESTE'));
    SET('medications', '[]');
    add('paracetamol', '1000 mg', { peqAlmoco: '1', freq: 'semanal' });
    add('paracetamol', '500 mg', { jantar: '1' });
    win.renderTable();
  }
  t('«Passar para a PEM»: tomas com «1x por semana»', win.tomasPorExtenso(G('medications')[0]) === '1 ao pequeno-almoço, 1x por semana' && win.tomasPorExtenso(G('medications')[1]) === '1 ao jantar');
  const g = JSON.parse(JSON.stringify(win.serializeCurrentGuide()));
  t('guia gravada leva freq só no não diário', g.meds[0].freq === 'semanal' && !('freq' in g.meds[1]));
  SET('medications', '[]');
  win.loadGuideIntoTable(g);
  t('guia lida traz freq de volta', G('medications')[0].freq === 'semanal' && win.medFreq(G('medications')[1]) === '');
  // guia antiga, sem o campo
  const antiga = { code: null, notes: '', meds: [{ key: 'paracetamol', dci: 'Paracetamol', comp: ['paracetamol'], nome: 'Paracetamol', forma: 'Comprimido', doseTxt: '1000 mg', put: 1,
    jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }] };
  win.loadGuideIntoTable(antiga);
  t('guia antiga sem freq abre como diária', win.medFreq(G('medications')[0]) === '' && !/1x por/.test(doc.getElementById('medsTableBody').textContent));
  t('valor estranho em freq conta como diário', win.medFreq({ freq: 'diario' }) === '' && win.medFreq({ freq: 'mensal' }) === 'mensal');

  // formulário: editar mostra a frequência; limpar volta a «Diária»
  SET('medications', '[]');
  add('paracetamol', '1000 mg', { peqAlmoco: '1', freq: 'mensal' });
  win.renderTable();
  let ok = false;
  try {
    win.editMed(G('medications')[0].id);
    ok = doc.getElementById('formFreq').value === 'mensal';
    doc.getElementById('formFreq').value = 'anual';
    win.saveNewMedication();
    ok = ok && G('medications')[0].freq === 'anual';
    win.clearAddForm();
    ok = ok && doc.getElementById('formFreq').value === '';
  } catch (e) { ok = false; console.log('    (erro no formulário: ' + e.message + ')'); }
  t('formulário: editar mostra «Mensal», guardar muda para anual, limpar volta a «Diária»', ok);

  // editar e guardar não perde a dose nem troca a marca ou a forma, seja qual for a ordem do Infarmed
  {
    const e = G('MEDS_BY_KEY').get('paracetamol');
    const mil = e.apres.filter(a => a[2] === '1000 mg');
    const mal = mil.filter(a => {
      SET('medications', '[]');
      G('medications').push({ id: 1, key: 'paracetamol', dci: e.dci, comp: e.comp, nome: a[0], forma: a[1], doseTxt: a[2], put: a[5],
        jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' });
      win.renderTable(); win.editMed(1);
      const cheia = doc.getElementById('formDose').value !== '';
      doc.getElementById('doseJantar').value = '1';
      win.saveNewMedication();
      const m = G('medications')[0];
      const bem = cheia && m.jantar === '1' && m.nome === a[0] && m.forma === a[1] && m.doseTxt === a[2];
      win.hideAddForm();
      return !bem;
    });
    t('editar: mantém dose, marca e forma em todas as apresentações' + (mal.length ? ' — falha em ' + mal.map(a => a[0] + ' ' + a[1]).join('; ') : ''), mil.length > 5 && mal.length === 0);
  }

  // doses máximas: o não diário não entra na soma do dia
  SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '6', almoco: '6', jantar: '6', freq: 'semanal' });
  let txt = analisar();
  t('doses máximas: semanal não entra na soma', !/ultrapassada/.test(txt) && /não entra na soma diária/.test(txt) && /1x por semana/.test(txt));
  add('paracetamol', '1000 mg', { peqAlmoco: '1', jantar: '1' });
  txt = analisar();
  t('doses máximas: o diário continua a contar', /dentro do máximo/.test(txt) && !/ultrapassada/.test(txt));
  G('medications')[1].almoco = '3';
  t('doses máximas: o diário acima do máximo continua a dar alerta', /ultrapassada: Paracetamol/i.test(analisar()));
  t('a FAQ das doses máximas fala dos semanais, mensais e anuais', /semanais, mensais, de 6 em 6 meses ou anuais/.test(html));

  for (const [freq, texto] of [['tresdias', /de 3 em 3 dias/], ['semestral', /de 6 em 6 meses/]]) {
    SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '6', almoco: '6', jantar: '6', freq });
    txt = analisar();
    t(`doses máximas: ${freq} não entra na soma do dia`, !/ultrapassada/.test(txt) && /não entra na soma diária/.test(txt) && texto.test(txt));
  }
  t('a FAQ das doses máximas fala das duas frequências novas', /\(dias alternados, de 3 em 3 dias, 2x por semana, semanais, mensais, de 6 em 6 meses ou anuais:/.test(html) && /dias alternados 4, de 3 em 3 dias 3, 2x por semana 2/.test(html));

  // «Não, obrigado» ao guardar: a guia não fica guardada e o código volta ao que era
  SET('medications', '[]'); add('paracetamol', '1000 mg', { peqAlmoco: '1' });
  SET('guideCode', 'null'); SET('currentGuideListId', 'null');
  let avisoNao = '';
  win.alert = (m) => { avisoNao = m; };
  win.saveGuide();
  const comCodigo = !!G('guideCode');
  win.closeSaveListModal();
  t('«Não, obrigado»: não diz «Guia guardada» e o código é desfeito', comCodigo && G('guideCode') === null && /não foi guardada/.test(avisoNao) && !/Guia guardada/.test(avisoNao));
  // «Cancelar» em «Dar um nome à guia»: igual a «Não, obrigado»; antes ficava à vista o código e o endereço de uma guia que não foi guardada
  avisoNao = '';
  win.saveGuide(); win.goToPatientInfo();
  const comCodigoNome = !!G('guideCode') && !doc.getElementById('patientModal').classList.contains('hidden');
  win.closePatientModal();
  t('«Cancelar» ao dar o nome: o código é desfeito e diz que não foi guardada', comCodigoNome && G('guideCode') === null && /não foi guardada/.test(avisoNao)
    && doc.getElementById('patientModal').classList.contains('hidden') && doc.getElementById('guideLinkDisplay').classList.contains('hidden'));
  win.alert = () => {};
  t('«Dar um nome à guia» diz que a guia também fica na conta de quem entrou', /Se entrou com a conta Google ou Microsoft, fica também nessa conta/.test(doc.getElementById('patientModal').textContent) && !/lado nenhum/.test(doc.getElementById('patientModal').textContent));
  t('a FAQ chama «Equivalências» ao separador da análise (já não «Preços»)', /<strong>Equivalências<\/strong>: doses equivalentes/.test(html) && !/<strong>Preços<\/strong>/.test(html) && !/Nos preços e nas associações/.test(html));
  t('a FAQ diz que as tomas não diárias ficam na frequência', /ficam marcadas na frequência do fármaco/.test(html) && !/ficam escritas nas notas do fármaco/.test(html));
  t('«Sincronização» passou a «Guardar também na sua conta»', /Guardar também na sua conta \(opcional\)/.test(html) && !/Sincronização na nuvem/.test(html));
  t('o formulário tem a escolha «Frequência»', /<select id="formFreq"[^>]*>\s*<option value="">Diária<\/option>/.test(html));
  t('o formulário tem «Dias alternados» e «2x por semana»', /<option value="alternados">Dias alternados<\/option>/.test(html) && /<option value="bissemanal">2x por semana<\/option>/.test(html));
  t('textos das frequências novas', win.medFreqTexto({ freq: 'alternados' }) === 'em dias alternados' && win.medFreqTexto({ freq: 'bissemanal' }) === '2x por semana');

  // máximo por semana (metotrexato, alendronato, risedronato)
  // uma apresentação contável em mg por unidade (comprimidos; as canetas «mg/ml» não contam)
  const mgDe = (key) => { const a = escolher(key, d => win.mgPorUnidade(d) != null); return { txt: a[2], mg: win.mgPorUnidade(a[2]) }; };
  const aln = mgDe('acido alendronico');
  SET('medications', '[]'); add('acido alendronico', aln.txt, { peqAlmoco: '1', freq: 'semanal' });
  txt = analisar();
  t('alendronato 1x por semana: dentro do máximo semanal', aln.mg <= 70 && !/ultrapassada/.test(txt) && /dose semanal de Ácido alendrónico/i.test(txt));
  G('medications')[0].peqAlmoco = String(Math.ceil(71 / aln.mg));
  t('alendronato acima de 70 mg por semana: alerta', /Dose máxima semanal ultrapassada: Ácido alendrónico/i.test(analisar()) && !/dentro do máximo/.test(analisar()));
  const mtx = mgDe('metotrexato');
  SET('medications', '[]'); add('metotrexato', mtx.txt, { peqAlmoco: '1' });
  txt = analisar();
  t('metotrexato diário: alerta próprio', /Metotrexato marcado como diário/i.test(txt) && /uma vez por semana/.test(txt));
  G('medications')[0].freq = 'semanal';
  t('metotrexato semanal com dose baixa: sem alerta', !/marcado como diário|ultrapassada/i.test(analisar()));
  G('medications')[0].freq = 'bissemanal'; G('medications')[0].peqAlmoco = String(Math.ceil(13 / mtx.mg));
  t('metotrexato 2x por semana acima de 25 mg: alerta com × 2 dias', /Dose máxima semanal ultrapassada: Metotrexato/i.test((txt = analisar())) && /× 2 dias/.test(txt));
  G('medications')[0].freq = 'mensal';
  t('metotrexato mensal: não entra na soma semanal', !/ultrapassada|marcado como diário/i.test(analisar()));
  G('medications')[0].freq = 'semestral';
  t('metotrexato de 6 em 6 meses: também não entra', !/ultrapassada|marcado como diário/i.test(analisar()));
  G('medications')[0].freq = 'tresdias'; G('medications')[0].peqAlmoco = String(Math.ceil(9 / mtx.mg));
  t('metotrexato de 3 em 3 dias acima de 25 mg por semana: alerta com × 3 dias', /Dose máxima semanal ultrapassada: Metotrexato/i.test((txt = analisar())) && /× 3 dias/.test(txt) && !/marcado como diário/i.test(txt));
  // mesmo com pouca dose, de 3 em 3 dias é mais de uma vez por semana. Nas outras frequências o aviso fica como estava
  const comMtx = (freq) => { SET('medications', '[]'); add('metotrexato', '2.5 mg', { peqAlmoco: '3', freq }); return analisar(); };
  txt = comMtx('tresdias');
  t('metotrexato de 3 em 3 dias, 3 × 2,5 mg: alerta próprio', /Metotrexato mais de uma vez por semana/.test(txt) && /está marcado de 3 em 3 dias\. Nas doenças inflamatórias toma-se uma vez por semana; mais vezes é tóxico e pode ser fatal\. Confirme a frequência\./.test(txt) && !/marcado como diário/.test(txt));
  t('metotrexato diário: só o alerta de sempre', /Metotrexato marcado como diário/.test((txt = comMtx(''))) && /todos os dias é tóxico/.test(txt) && !/mais de uma vez por semana/.test(txt));
  t('metotrexato semanal, mensal, em dias alternados ou 2x por semana: como antes, sem este alerta', ['semanal', 'mensal', 'semestral', 'alternados', 'bissemanal'].every((f) => !/mais de uma vez por semana|marcado como diário/.test(comMtx(f))));
  // metformina com a função renal diminuída: 1000 mg por dia com TFGe entre 30 e 44
  const comTfg = (v) => SET('clinicalData', v == null ? 'null' : JSON.stringify({ tfg: v, dx: {}, duracoes: {} }));
  SET('medications', '[]'); add('metformina', '1000 mg', { peqAlmoco: '1', jantar: '1' });
  comTfg(35); txt = analisar();
  t('metformina 2000 mg com TFGe 35: alerta', /Dose máxima ultrapassada: Metformina/i.test(txt) && /com TFGe entre 30 e 44 \(a deste utente é 35\)/.test(txt) && /1000 mg por dia/.test(txt));
  comTfg(30); t('… e com TFGe 30', /ultrapassada: Metformina/i.test(analisar()));
  comTfg(44.5); t('… e com TFGe 44,5', /a deste utente é 44,5/.test(analisar()));
  comTfg(45); t('2000 mg com TFGe 45 não há alerta', !/ultrapassada/.test(analisar()));
  G('medications')[0].almoco = '1';
  for (const v of [45, 59.5]) { comTfg(v); txt = analisar();
    t('3000 mg com TFGe ' + v + ': alerta com o máximo de 2000 mg', /ultrapassada: Metformina/i.test(txt) && /com TFGe entre 45 e 59/.test(txt) && /é 2000 mg por dia/.test(txt)); }
  comTfg(60); t('3000 mg com TFGe 60 não há alerta', !/ultrapassada/.test(analisar()));
  G('medications')[0].almoco = '';
  comTfg(29); txt = analisar();
  t('com TFGe 29 diz que está contraindicada, também antes dos 65 anos', /Metformina contraindicada com TFGe abaixo de 30/.test(txt) && !/ultrapassada|dentro do máximo/.test(txt));
  comTfg(null); t('sem TFGe não há alerta', !/ultrapassada/.test(analisar()));
  comTfg(35); G('medications')[0].jantar = '';
  t('metformina 1000 mg com TFGe 35: sem alerta', !/ultrapassada/.test(analisar()));
  SET('medications', '[]'); add('metformina + sitagliptina', '1000 mg + 50 mg', { peqAlmoco: '1', jantar: '1' });
  txt = analisar();
  t('conta também dentro de associações, e só a metformina', /ultrapassada: Metformina/i.test(txt) && !/ultrapassada: Sitagliptina/i.test(txt));
  comTfg(null);
  const comTudo = () => { const o = { dup: true, dose: true, inter: true, price: false, combo: false, stopp: false }; win.eval('pendingAnalysisOptions = ' + JSON.stringify(o)); win.runAnalysis(false, o); };
  // abre no separador com avisos graves, e não no primeiro em verde
  SET('medications', '[]'); add('metformina', '1000 mg', { peqAlmoco: '1', jantar: '1' }); add('amlodipina', '5 mg', { peqAlmoco: '1' }); comTfg(20); SET('activeAnalysisCat', 'null');
  comTudo();
  t('há mais do que um separador', rc.querySelectorAll('button').length > 1 && /Intera/.test(rc.textContent));
  t('a análise abre no separador com avisos graves', G('activeAnalysisCat') === 'dose');
  SET('activeAnalysisCat', "'inter'"); comTudo();
  t('depois de uma correção fica no separador em que estava', G('activeAnalysisCat') === 'inter');
  // TFGe abaixo de 5: pergunta se não é a creatinina
  comTfg(null); SET('lastAnalysisState', 'null');
  { const antes = win.confirm; let pergunta = '', resposta = false; win.confirm = (m) => { pergunta = m; return resposta; };
    win.openClinicalModal(); doc.getElementById('clTfg').value = '1.6'; win.saveClinicalData();
    t('TFGe 1,6: pergunta e, com «Cancelar», não guarda', /Escreveu 1,6/.test(pergunta) && /não a creatinina/.test(pergunta) && G('clinicalData') === null);
    resposta = true; win.saveClinicalData(); t('com «OK» guarda', G('clinicalData').tfg === 1.6);
    pergunta = ''; doc.getElementById('clTfg').value = '35'; win.saveClinicalData(); t('TFGe 35: não pergunta nada', pergunta === '' && G('clinicalData').tfg === 35);
    win.confirm = antes; }
  t('a FAQ fala da metformina e da TFGe', /<strong>Função renal:<\/strong> o máximo da metformina passa a 2000 mg por dia com TFGe entre 45 e 59, e a 1000 mg/.test(html));
  t('a FAQ fala do máximo por semana', /<strong>Por semana:<\/strong> o metotrexato em comprimidos \(25 mg\)/.test(html));
  SET('medications', '[]');
  win.alert = alertOrig;
}

secao('19c. Pesquisa: a substância isolada vem primeiro');
{
  // o jsdom não tem innerText: as sugestões escrevem-no, por isso passa a textContent
  if (!Object.getOwnPropertyDescriptor(win.HTMLElement.prototype, 'innerText'))
    Object.defineProperty(win.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; }, set(v) { this.textContent = v; } });
  const inp = doc.getElementById('formSubstancia'), box = doc.getElementById('substanciaSuggestions');
  const procurar = (q) => { inp.value = q; win.onSubstanciaInput(); return [...box.children].map(d => d.textContent); };
  let s = procurar('parace');
  t('«parace» → Paracetamol primeiro (veio: ' + s[0] + ')', s[0] === 'Paracetamol');
  t('«parace» → associações começadas por paracetamol antes de «Ácido acetilsalicílico + …»',
    s.findIndex(x => /^Paracetamol \+/.test(x)) < s.findIndex(x => /^Ácido acetilsalicílico/.test(x)) || !s.some(x => /^Ácido acetilsalicílico/.test(x)));
  s = procurar('ibupro');
  t('«ibupro» → Ibuprofeno primeiro (veio: ' + s[0] + ')', s[0] === 'Ibuprofeno');
  s = procurar('alendronato');
  t('«alendronato» → Ácido alendrónico primeiro (veio: ' + s[0] + ')', s[0] === 'Ácido alendrónico');
  t('«Quantos comprimidos em cada toma?» e o nome de cada refeição por cima da caixa', /Quantos comprimidos em cada toma\?/.test(html) && /Jejum<input type="number" id="doseJejum"/.test(html) && !/placeholder="P\.Alm"[^>]*id=|id="dosePeqAlmoco" placeholder/.test(html));
  let pi = win.buildPendingItem('alendronato 70 mg semanal');
  t('alendronato semanal sem hora: sugerido em jejum', pi.slots.jejum > 0 && !pi.slots.peqAlmoco && pi.suggested);
  pi = win.buildPendingItem('alendronato 70 mg semanal ao pequeno-almoço');
  t('com a hora escrita, fica a que o médico escreveu', pi.slots.peqAlmoco > 0 && !pi.slots.jejum);
  pi = win.buildPendingItem('sinvastatina 20 mg 1x/dia');
  t('os outros continuam ao pequeno-almoço', pi.slots.peqAlmoco > 0 && !pi.slots.jejum);
  inp.value = ''; win.onSubstanciaInput();
}

secao('19e. Listas, separadores e nome da guia');
{
  const w = win, $ = (id) => doc.getElementById(id);
  // «Adicionar lista»: intervalos em horas
  const um = (txt) => w.eval(`splitMedList(${JSON.stringify(txt)}).flatMap(buildPendingItems)`)[0];
  const tomas = (p) => Object.keys(p.slots).sort().join(',');
  let p = um('paracetamol 1 g 4/4h');
  t('lista: «4/4h» → 6 tomas, sugeridas', p.key === 'paracetamol' && p.freq === 6 && p.suggested && tomas(p) === 'almoco,deitar,jantar,jejum,lanche,peqAlmoco');
  p = um('paracetamol 1 g de 4 em 4 horas');
  t('lista: «de 4 em 4 horas» → 6 tomas', p.freq === 6 && Object.keys(p.slots).length === 6);
  p = um('paracetamol 1 g 4/4h SOS');
  t('lista: «4/4h SOS» fica só em SOS', tomas(p) === 'sos');
  p = um('paracetamol 1 g 6/6h');
  t('lista: «6/6h» → 4 tomas', p.freq === 4 && Object.keys(p.slots).length === 4 && p.suggested);
  p = um('ibuprofeno 400 mg 8/8h');
  t('lista: «8/8h» → 3 tomas', p.freq === 3 && tomas(p) === 'almoco,jantar,peqAlmoco');
  p = um('amoxicilina 500 mg 12/12h');
  t('lista: «12/12h» → 2 tomas', p.freq === 2 && tomas(p) === 'jantar,peqAlmoco');
  p = um('morfina 10 mg 2/2h');
  t('lista: «2/2h» não adivinha as tomas e fica na nota', tomas(p) === '' && p.notes === 'de 2 em 2 horas');
  p = um('fentanilo 25 mcg/h 72/72h');
  t('lista: «72/72h» → de 3 em 3 dias', p.periodo === 'tresdias' && p.notes === '' && p.suggested);
  p = um('fentanilo 25 mcg/h 96/96h');
  t('lista: «96/96h» fica na nota', p.notes === '96/96h' && p.suggested && !Object.keys(p.slots).length);
  p = um('alendronato 70 mg 48/48h');
  t('lista: «48/48h» → dias alternados', p.periodo === 'alternados');
  // a frequência não diária vê-se como a dose
  t('guia: «1x por semana» a negrito, sem letra pequena cinzenta', /const freqHtml = freqTxt \? ` <span class="font-bold text-orange-800/.test(html));
  // nome da guia
  t('nome da guia: exemplo sem nome do doente', /Não use o nome do doente/.test($('patientModal').textContent) && /metotrexato/.test($('guideNameInput').placeholder));
  t('nome da guia: «Maria Silva AR» parece nome de pessoa', w.pareceNomeDePessoa('Maria Silva AR') && w.pareceNomeDePessoa('Ana de Sousa'));
  t('nome da guia: «AR + metotrexato» e «IC + FA, idoso» não', !w.pareceNomeDePessoa('AR + metotrexato') && !w.pareceNomeDePessoa('IC + FA, idoso') && !w.pareceNomeDePessoa('Insuficiência cardíaca + FA'));
  $('guideNameInput').value = 'Maria Silva AR'; w.avisarNomeDePessoa();
  const avisou = !$('guideNameAviso').classList.contains('hidden');
  $('guideNameInput').value = 'AR + metotrexato'; w.avisarNomeDePessoa();
  t('nome da guia: avisa só quando parece um nome', avisou && $('guideNameAviso').classList.contains('hidden'));
  // as ferramentas num só menu, à vista no topo, no computador e no telemóvel
  const menuF = $('toolsMenu');
  t('ferramentas: um só menu, no topo, com as cinco', !!menuF && menuF.closest('header') && !$('toolsBtn').classList.contains('hidden')
    && [...menuF.querySelectorAll('a')].map((a) => a.textContent).join() === 'Antibioterapia,Doses pediátricas,Estatinas,Equivalência de opioides,Troca de antidepressivos');
  t('ferramentas: já não estão no ☰ nem por cima da guia', !/fc(Atb|Ped|Est|Opi|Ant)View/.test($('hamburgerMenu').innerHTML + $('guideContentView').innerHTML));
  if (menuF) {
    const fechado = (id) => $(id).classList.contains('hidden');
    $('hamburgerBtn').click(); $('toolsBtn').click();
    t('ferramentas: abre ao clicar e fecha o ☰', !fechado('toolsMenu') && fechado('hamburgerMenu'));
    $('hamburgerBtn').click(); t('ferramentas: abrir o ☰ fecha-as', fechado('toolsMenu') && !fechado('hamburgerMenu')); $('hamburgerBtn').click();
    $('toolsBtn').click(); doc.body.click(); t('ferramentas: clicar fora fecha', fechado('toolsMenu'));
    $('toolsBtn').click(); menuF.querySelectorAll('a')[2].click();
    t('ferramentas: escolher abre a ferramenta e fecha o menu', fechado('toolsMenu') && !fechado('fcEstView')); w.showView('guideContentView');
  }
  // pormenores
  t('«Fechar» da janela «PEMPal para Windows» bem à vista', /border-gray-300 text-gray-700[^"]*">Fechar</.test($('windowsModal').innerHTML));
  t('etiqueta «sugerido» explicada', /sugerido\$\{[^}]*\}: confirme/.test(html) && /O PEMPal propôs uma: confirme ou mude/.test(html));
  const apr = (f, mg, ml) => w.fcPedApresTexto({ forma: f, mg, ml });
  t('doses pediátricas: «250 mg/5 ml» não se repete', apr('Pó para suspensão oral 250 mg/5 ml', 250, 5) === 'Pó para suspensão oral 250 mg/5 ml' && apr('Supositório 75 mg', 75, null) === 'Supositório 75 mg');
  t('doses pediátricas: «2,5 mg» com vírgula', apr('Solução oral 0,5 mg/ml', 2.5, 5) === 'Solução oral 0,5 mg/ml · 2,5 mg/5 ml' && apr('Comprimido 25 mg', 5, null) === 'Comprimido 25 mg · 5 mg');
  t('estatinas: uma só data da lista do Infarmed explicada', !/verificado a/.test(JSON.stringify(G('FC_ESTATINAS'))) && /Os preços vêm da lista mais recente/.test(G('FC_ESTATINAS').nota));
  const cist = G('FC_ATB').capitulos[3].temas[0];
  t('cistite: notas renumeradas e explicadas', cist.grupos.map((g) => g.grupo).join('|') === 'Mulher (1)(3)|Grávida|Homem (2)(3)' && /Numeração das notas corrigida pelo PEMPal/.test(cist.observacoes.join(' ')));
}

secao('20. Endereço da página e link da guia');
// Abre a página num endereço e devolve, ao fim de um instante, os avisos (alert) e o campo de pesquisa.
const abrirEm = (url) => new Promise((resolve) => {
  const avisos = [];
  const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url,
    beforeParse(w) { w.alert = (m) => avisos.push(String(m)); } });
  setTimeout(() => resolve({ avisos, pesquisa: d.window.document.getElementById('guideSearch').value, w: d.window }), 300);
});
const avisoGuia = (r) => r.avisos.some((m) => /Guia não encontrada/.test(m));
(async () => {
  for (const url of ['https://pempal.pages.dev/pempal', 'https://pempal.pages.dev/pempal.html', 'https://rmalha.github.io/PemPal/pempal.html', 'https://pempal.pages.dev/']) {
    const r = await abrirEm(url);
    t('sem aviso de guia ao abrir ' + url, !avisoGuia(r) && r.pesquisa === '');
  }
  const r1 = await abrirEm('https://pempal.pages.dev/pempal?guia=ab3k7q');
  t('?guia=CÓDIGO procura essa guia', r1.pesquisa === 'AB3K7Q' && avisoGuia(r1));
  const r2 = await abrirEm('https://exemplo.pt/pempal.html/AB3K7Q');
  t('links antigos .../CÓDIGO continuam a ser lidos', r2.pesquisa === 'AB3K7Q');
  t('link da guia usa ?guia=', r1.w.buildGuideLink('AB3K7Q') === 'https://pempal.pages.dev/pempal?guia=AB3K7Q');
  // uma guia já guardada neste navegador abre-se pelo endereço (antes, a procura corria antes de o
  // armazenamento arrancar e dizia sempre «Guia não encontrada»: o endereço e o QR code da folha não abriam nada)
  {
    const guardada = { id: 'g-end', createdAt: 5, updatedAt: 6, nome: 'ensaio', code: 'AB3K7Q', savedAt: '20/12/2026 10:00', notes: '',
      meds: [{ key: 'ramipril', dci: 'Ramipril', comp: ['ramipril'], nome: 'Ramipril', forma: 'Comprimido', doseTxt: '5 mg', put: 0.12, jejum: '', peqAlmoco: '1', almoco: '', lanche: '', jantar: '', deitar: '', sos: '', notes: '' }] };
    const avisos = [];
    const dg = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.pages.dev/pempal?guia=ab3k7q',
      beforeParse(w) { w.alert = (m) => avisos.push(String(m)); w.scrollTo = () => {}; w.localStorage.setItem('pempal.guias', JSON.stringify([guardada])); } });
    await new Promise((r) => setTimeout(r, 300));
    t('?guia=CÓDIGO abre a guia guardada neste navegador', dg.window.eval('guideCode') === 'AB3K7Q' && dg.window.eval('medications.length') === 1 && !avisos.some((m) => /Guia não encontrada/.test(m)));
    dg.window.close();
  }
  // o índice das interações não se faz ao abrir a página, só na primeira vez que é preciso
  t('o índice das interações só se faz quando é preciso, com o mesmo resultado nos dois sentidos', r1.w.eval('INTERACTIONS_INDEX') === null
    && r1.w.eval('(()=>{ const p=INTER_PAIRS[0], a=INTER_SUBST[p[0]], b=INTER_SUBST[p[1]]; return !!findInteraction(a,b) && !!findInteraction(b,a) && findInteraction(a,"substância que não existe")===null && INTERACTIONS_INDEX.size>0; })()'));

  secao('21. Entrar / sincronização na nuvem');
  {
    // o ID da Google está preenchido; o da Microsoft ainda não
    t('o ID de cliente da Google está preenchido', /const GOOGLE_CLIENT_ID = '\d+-[a-z0-9]+\.apps\.googleusercontent\.com';/.test(html));
    // sem IDs de cliente: nada à vista
    const htmlSem = html.replace(/const GOOGLE_CLIENT_ID = '[^']*';/, "const GOOGLE_CLIENT_ID = '';").replace(/const MICROSOFT_CLIENT_ID = '[^']*';/, "const MICROSOFT_CLIENT_ID = '';");
    const ds = new JSDOM(htmlSem, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.pages.dev/pempal',
      beforeParse(w) { w.alert = () => {}; } });
    await new Promise((r) => setTimeout(r, 300));
    const d = ds.window.document;
    t('botão «Entrar» existe junto ao menu', !!d.getElementById('cloudBtn') && d.getElementById('cloudBtn').closest('header') !== null);
    t('sem IDs, o botão «Entrar» fica escondido', d.getElementById('cloudBtn').classList.contains('hidden'));
    t('sem IDs, a caixa da Lista de Guias fica escondida', d.getElementById('cloudSyncBox').classList.contains('hidden'));
    // com o ID da Google preenchido (o da página) e sem o da Microsoft
    const htmlG = html.replace(/const MICROSOFT_CLIENT_ID = '[^']*';/, "const MICROSOFT_CLIENT_ID = '';");
    const avisos = [];
    const dg = new JSDOM(htmlG, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.pages.dev/pempal',
      beforeParse(w) { w.alert = (m) => avisos.push(String(m)); } });
    await new Promise((r) => setTimeout(r, 300));
    const b = dg.window.document.getElementById('cloudBtn');
    t('com o ID da Google, o botão «Entrar» aparece', !b.classList.contains('hidden') && dg.window.document.getElementById('cloudBtnText').textContent === 'Entrar');
    b.dispatchEvent(new dg.window.MouseEvent('click', { bubbles: true }));
    const menu = dg.window.document.getElementById('cloudMenu');
    t('carregar em «Entrar» abre o menu da nuvem', !menu.classList.contains('hidden'));
    t('o menu mostra o Google Drive e não o OneDrive (sem ID)', /Google Drive/.test(menu.textContent) && !/OneDrive/.test(menu.textContent));
    const caixaLembrar = menu.querySelector('input[data-lembrar]');
    t('o menu «Entrar» tem «Lembrar-me neste computador», desligado por omissão', !!caixaLembrar && /Lembrar-me neste computador/.test(caixaLembrar.parentNode.textContent) && !caixaLembrar.checked);
    t('com a dica «Não use em computadores partilhados.»', /Não use em computadores partilhados\./.test(menu.textContent));
    caixaLembrar.click();
    t('marcar a caixa fica guardado neste navegador', dg.window.localStorage.getItem('pempal.lembrar') === '1' && dg.window.eval('CloudSync.lembrar') === true);
    t('a caixa continua marcada ao voltar a desenhar o menu', menu.querySelector('input[data-lembrar]').checked);
    t('clicar na caixa não fecha o menu', !menu.classList.contains('hidden'));
    menu.querySelector('input[data-lembrar]').click();
    t('desmarcar volta a «só nesta sessão»', dg.window.localStorage.getItem('pempal.lembrar') === '0');
    dg.window.document.body.dispatchEvent(new dg.window.MouseEvent('click', { bubbles: true }));
    t('clicar fora fecha o menu da nuvem', menu.classList.contains('hidden'));
    t('Microsoft: a sessão fica no localStorage só com «Lembrar-me»', /cacheLocation: lembrar\(\) \? 'localStorage' : 'sessionStorage'/.test(html));
    // sem «Lembrar-me» (por omissão): a conta passa para a sessão e a cache antiga da Microsoft sai do disco
    const abrirCom = (prep) => new Promise((resolve) => {
      const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.pages.dev/pempal',
        beforeParse(w) { w.alert = () => {}; prep(w); } });
      setTimeout(() => resolve(d.window), 300);
    });
    const msId = (/const MICROSOFT_CLIENT_ID = '([^']*)'/.exec(html) || [])[1];
    const guardarAntigo = (w) => {
      w.localStorage.setItem('pempal.cloud', JSON.stringify({ google: { email: 'a@b.pt' }, microsoft: null }));
      w.localStorage.setItem('msal.account.keys', JSON.stringify(['conta-1']));
      w.localStorage.setItem('conta-1', '{}');
      w.localStorage.setItem('msal.token.keys.' + msId, JSON.stringify({ refreshToken: ['rt-1'], accessToken: [], idToken: [] }));
      w.localStorage.setItem('rt-1', '{}');
      w.localStorage.setItem('pempal.outra', 'fica');
    };
    const ws = await abrirCom(guardarAntigo);
    t('sem «Lembrar-me», a conta guardada passa para esta sessão', ws.localStorage.getItem('pempal.cloud') === null && /a@b\.pt/.test(ws.sessionStorage.getItem('pempal.cloud') || '') && ws.eval('CloudSync.google.lembrado') === true);
    t('sem «Lembrar-me», a sessão antiga da Microsoft sai do disco', ['msal.account.keys', 'conta-1', 'msal.token.keys.' + msId, 'rt-1'].every((k) => ws.localStorage.getItem(k) === null) && ws.localStorage.getItem('pempal.outra') === 'fica');
    ws.eval('CloudSync.mudarLembrar(true)');
    t('ao marcar «Lembrar-me», a conta passa para o disco', /a@b\.pt/.test(ws.localStorage.getItem('pempal.cloud') || '') && ws.sessionStorage.getItem('pempal.cloud') === null);
    ws.close();
    const wl = await abrirCom((w) => { guardarAntigo(w); w.localStorage.setItem('pempal.lembrar', '1'); });
    t('com «Lembrar-me», fica tudo como estava', /a@b\.pt/.test(wl.localStorage.getItem('pempal.cloud') || '') && wl.localStorage.getItem('rt-1') === '{}'
      && wl.document.querySelector('#cloudSyncBoxHeader input[data-lembrar]').checked);
    wl.close();
    // fusão: guias apagadas não voltam
    const CS = r1.w.eval('CloudSync');
    const a = { id: 'a', createdAt: 1, updatedAt: 10 }, b2 = { id: 'b', createdAt: 1, updatedAt: 30 };
    const fundidas = CS._fundir([a], [b2], { a: 20, b: 20 }).map((g) => g.id);
    t('guia apagada depois da última alteração sai', !fundidas.includes('a'));
    t('guia alterada depois de apagada fica', fundidas.includes('b'));
    t('fica a versão mais recente de cada guia', CS._fundir([{ id: 'x', updatedAt: 5, v: 1 }], [{ id: 'x', updatedAt: 9, v: 2 }], {})[0].v === 2);
    t('o ficheiro antigo da nuvem (só uma lista) continua a ser lido', CS._lerFicheiro([a]).guias.length === 1 && Object.keys(CS._lerFicheiro([a]).apagadas).length === 0);
    const priv = fs.readFileSync(path.join(__dirname, 'privacidade.html'), 'utf8');
    t('existe a política de privacidade e fala da pasta privada e do e-mail', /drive|Drive/.test(priv) && /e-mail/.test(priv) && /pempal@proton\.me/.test(priv));
    t('o «Sobre» e o menu «Entrar» ligam à política de privacidade', (html.match(/href="privacidade\.html"/g) || []).length === 2);
    t('OneDrive: ID preenchido e aceita contas pessoais e institucionais', /const MICROSOFT_CLIENT_ID = '[0-9a-f-]{36}'/.test(html) && /login\.microsoftonline\.com\/common'/.test(html));
    t('sincroniza sozinho: de 30 em 30 s e ao voltar à página', /setInterval\(sincronizarSeVisivel, 30000\)/.test(html) && /addEventListener\('visibilitychange', sincronizarSeVisivel\)/.test(html));
    t('a biblioteca da Microsoft vem da pasta vendor/ do próprio site', /MSAL_URL = VENDOR_BASE \+ 'msal-browser-3\.\d+\.\d+\//.test(html) && !/alcdn\.msauth\.net/.test(html));
    // «Apagar tudo deste computador»: pergunta antes, apaga guias e chaves (menos o aspeto), sai da nuvem só aqui
    {
      let perguntas = [];
      const wa = await abrirCom((w) => {
        w.confirm = (m) => { perguntas.push(String(m)); return perguntas.length > 1; };
        guardarAntigo(w);
        w.localStorage.setItem('pempal.lembrar', '1'); w.localStorage.setItem('pempal.tema', 'escuro');
        w.localStorage.setItem('pempal.cloud.apagadas', '{"x":1}'); w.sessionStorage.setItem('pempal.cloud', '{}');
      });
      await wa.eval("GuiaStore.guardar({id:'g-1', code:'AB3K7Q', nome:'teste', createdAt:1, updatedAt:1, meds:[]})");
      const btn = wa.document.getElementById('apagarTudoBtn');
      t('a Lista de Guias tem «Apagar tudo deste computador», com o estilo de «ELIMINAR»', !!btn && btn.textContent === 'Apagar tudo deste computador'
        && btn.closest('#guidesListView') !== null && btn.classList.contains('text-red-500') && btn.classList.contains('border-red-200'));
      await wa.apagarTudoDesteComputador();
      t('pergunta antes e, sem confirmar, não apaga nada', /Apagar todas as guias e dados deste computador\?/.test(perguntas[0]) && /Não se pode desfazer/.test(perguntas[0])
        && (await wa.eval('GuiaStore.listar()')).length === 1);
      await wa.apagarTudoDesteComputador();
      const chaves = (s) => { const r = []; for (let i = 0; i < s.length; i++) r.push(s.key(i)); return r; };
      t('confirmado: não fica nenhuma guia', (await wa.eval('GuiaStore.listar()')).length === 0);
      t('confirmado: só fica o aspeto (pempal.tema); sai tudo o resto do PEMPal e da Microsoft',
        JSON.stringify(chaves(wa.localStorage)) === '["pempal.tema"]' && chaves(wa.sessionStorage).length === 0);
      t('fica desligado da nuvem neste computador', wa.eval('CloudSync.ligado') === false && wa.eval('CloudSync.google.lembrado') === false);
      const aviso = wa.document.getElementById('apagarTudoAviso');
      t('diz que a cópia na nuvem fica e liga à página de privacidade', !aviso.classList.contains('hidden') && /Google Drive ou no OneDrive continua lá/.test(aviso.textContent)
        && !!aviso.querySelector('a[href="privacidade.html#apagar"]'));
      t('a sincronização que ia a meio pára sem gravar (contador de geração)', /if\(parou\(\)\) return;/.test(html) && /geracao\+\+/.test(html));
      t('a política de privacidade fala do botão', /Apagar tudo deste computador/.test(priv) && /id="apagar"/.test(priv));
      wa.close();
    }
  }
  secao('21. Lista recebida pela ligação (Ajudante PEM do MGF+)');
  {
    const abrirCom = (url, espera) => new Promise((resolve) => {
      const avisos = [];
      const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url,
        beforeParse(w) { w.alert = (m) => avisos.push(String(m)); } });
      setTimeout(() => resolve({ avisos, w: d.window }), espera || 600);
    });
    const lista = encodeURIComponent('Sertralina 50 mg ao jantar\nAtorvastatina 10 mg\nCoisa que nao existe 3 mg');
    const r = await abrirCom('https://pempal.mgfmais.pt/pempal#juntar=' + lista);
    const d = r.w.document, pend = r.w.eval('listPending');
    t('os 3 fármacos da ligação ficam para rever', pend.length === 3);
    t('abre logo o ecrã de revisão', !d.getElementById('listModal').classList.contains('hidden') && !d.getElementById('listStepReview').classList.contains('hidden'));
    t('a sertralina vem com a dose e a toma', pend[0].key === 'sertralina' && pend[0].apresIdx != null && !!pend[0].slots.jantar);
    t('o que não se reconhece fica por resolver', pend[2].entry == null);
    t('a lista sai do endereço', r.w.location.hash === '' && !/juntar/.test(r.w.location.href));
    t('nada entra na guia sem o médico confirmar', r.w.eval('medications').length === 0);
    r.w.confirmListAdd();
    t('ao confirmar, só entra o que está completo', r.w.eval('medications').length === 1 && r.avisos.some((m) => /a partir da PEM/.test(m)));
    // com o código de uma guia guardada: abre-a e não repete o que já lá está
    await r.w.eval("GuiaStore.guardar({id:'g-teste', code:'AB3K7Q', nome:'teste', createdAt:1, updatedAt:1, meds:[{key:'sertralina', dci:'Sertralina', comp:'', nome:'Sertralina', forma:'Comprimido', doseTxt:'50 mg', put:'', jantar:1}]})");
    r.avisos.length = 0;
    await r.w.juntarListaRecebida(['Sertralina 50 mg ao jantar', 'Atorvastatina 10 mg'], 'AB3K7Q');
    t('com o código, abre essa guia', r.w.eval('guideCode') === 'AB3K7Q' && r.w.eval('medications').length === 1);
    t('o que já está na guia não se repete', r.w.eval('listPending').length === 1 && r.avisos.some((m) => /já estava/.test(m)));
    // um código que não está neste dispositivo
    const r3 = await abrirCom('https://pempal.mgfmais.pt/pempal?guia=ZZZZZZ#juntar=' + lista, 2800);
    t('guia que não está no dispositivo: avisa e fica numa guia nova', r3.avisos.some((m) => /não está guardada/.test(m)) && r3.w.eval('guideCode') === null && r3.w.eval('listPending').length === 3);
    await r3.w.juntarListaRecebida(['Azitromicina + Vonoprazan 1 ao jantar'], '');
    t('lista da PEM: a metade que não se reconhece fica à vista', r3.w.eval("listPending.map(p=>(p.key||'NR')+(p.suggested?' ?':'')).join('|')") === 'azitromicina ?|NR ?');
    // sem lista no endereço, tudo como antes
    const r4 = await abrirCom('https://pempal.mgfmais.pt/pempal#outra-coisa');
    t('sem lista no endereço não abre nada', r4.w.document.getElementById('listModal').classList.contains('hidden'));
  }
  secao('22. Ferramentas: doses pediátricas e estatinas');
  {
    const w = win, d = doc, $ = (id) => d.getElementById(id);
    const meds = G('FC_PEDIATRIA').medicamentos;
    // só uma tabela para consulta, sem peso, sem idade e sem contas.
    // A calculadora fica desligada (DOSES_PED_CALCULADORA = false), com o formulário guardado num <template>.
    const semPesoNemCalculo = () => {
      const vista = $('fcPedView');
      const campos = [...vista.querySelectorAll('input, select, textarea, [contenteditable]')];
      return campos.length === 1 && campos[0].id === 'fcPedFiltro' && campos[0].type === 'search'
        && ['fcPedCalc', 'fcPedPeso', 'fcPedAnos', 'fcPedMeses', 'fcPedResultado', 'fcPedInd', 'fcPedApr'].every((id) => !$(id))
        && !/peso \(kg\)|idade: anos|escreva o peso|escreva a idade/i.test(vista.textContent)
        && ![...vista.querySelectorAll('[oninput], [onchange]')].some((el) => /fcPedCalcular/.test(el.getAttribute('oninput') + el.getAttribute('onchange')));
    };
    {
      t('doses pediátricas: a calculadora está desligada (DOSES_PED_CALCULADORA = false)', G('DOSES_PED_CALCULADORA') === false && G('typeof DOSES_PED_SUSPENSAS') === 'undefined');
      w.showView('fcPedView');
      const lista = $('fcPedLista'), texto = () => lista.textContent.replace(/\s+/g, ' ');
      t('doses pediátricas: abre a tabela', !$('fcPedTabela').classList.contains('hidden'));
      t('doses pediátricas: por baixo do título diz «A calculadora pelo peso continua suspensa.» (sem falar no INFARMED)', !!$('fcPedSuspensa') && $('fcPedSuspensa').textContent === 'A calculadora pelo peso continua suspensa.'
        && $('fcPedSuspensa').previousElementSibling === $('fcPedSub') && !/INFARMED/.test($('fcPedView').textContent));
      t('doses pediátricas: NENHUM campo de peso, de idade ou de cálculo (só «Procurar medicamento»)', semPesoNemCalculo());
      t('doses pediátricas: o formulário da calculadora só existe guardado no <template>, fora da página', !!$('fcPedCalcModelo') && $('fcPedCalcModelo').content.querySelector('#fcPedPeso') && !d.querySelector('#fcPedView #fcPedPeso'));
      w.fcPedCalcular();
      t('doses pediátricas: chamar a calculadora à força não faz nada', semPesoNemCalculo() && !$('fcPedResultado'));
      // sem pesquisa não aparecem todos; com pesquisa, só o escolhido
      const procurar = (q) => { $('fcPedFiltro').value = q; w.fcPedMostrarTabela(); return [...lista.querySelectorAll('.fc-ped-cartao h3')].map((h) => h.textContent); };
      const nomesVistos = () => [...lista.querySelectorAll('h3, button')].map((h) => h.textContent);
      const escolhas = () => [...lista.querySelectorAll('button')].map((b) => b.textContent);
      t('doses pediátricas: sem pesquisa não aparece nenhum medicamento', procurar('').length === 0 && /Escreva o nome ou a marca/.test(texto()));
      t('doses pediátricas: com vários, só os nomes para escolher', procurar('amoxi').length === 0 && escolhas().length === 4);
      [...lista.querySelectorAll('button')][1] && [...lista.querySelectorAll('button')][1].click();
      t('doses pediátricas: escolhido um, aparece só esse', [...lista.querySelectorAll('.fc-ped-cartao h3')].map((h) => h.textContent).join() === 'Amoxicilina + ácido clavulânico 4:1 (250 mg + 62,5 mg/5 ml)');
      t('doses pediátricas: «paracetamol» mostra o oral e deixa ver o retal', procurar('paracetamol').join() === 'Paracetamol' && escolhas().join() === 'Paracetamol (retal)');
      t('doses pediátricas: todos os medicamentos se encontram pelo nome, um de cada vez', meds.every((m) => procurar(w.eval('fcPedNome')(m)).join() === w.eval('fcPedNome')(m)));
      const caixa = d.createElement('div'); caixa.innerHTML = meds.map((m) => w.fcPedCartao(m)).join('');
      const cartoes = [...caixa.querySelectorAll('.fc-ped-cartao')];
      t('doses pediátricas: um cartão por medicamento, com as apresentações', cartoes.length === meds.length && cartoes.every((c) => /Apresentações:/.test(c.textContent)));
      t('doses pediátricas: cada indicação tem dose, tomas, máximo e a fonte', meds.every((m, i) => {
        const linhas = [...cartoes[i].querySelectorAll('tbody tr')];
        return linhas.length === m.esquemas.length && linhas.every((tr, k) => tr.cells.length === 4 && (!m.esquemas[k].fonte || tr.querySelector('details summary').textContent === 'Fonte'));
      }));
      // Nenhum número calculado: todos os números da tabela vêm dos dados (ou são horas e idades até 24)
      const numeros = (s) => (s.replace(/(\d)[\s  ](?=\d{3}\b)/g, '$1').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(',', '.')));
      const dosDados = new Set(numeros(JSON.stringify(G('FC_PEDIATRIA'))).concat(Array.from({ length: 25 }, (_, i) => i)));
      const pedacos = [...caixa.querySelectorAll('*')].flatMap((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent)).join(' | ');   // célula a célula, sem colar números vizinhos
      const deFora = numeros(pedacos).filter((n) => !dosDados.has(n));
      t('doses pediátricas: NENHUM cálculo (todos os números da tabela estão nos dados)' + (deFora.length ? ' — fora: ' + deFora.slice(0, 5).join(' ') : ''), deFora.length === 0);
      const par = cartoes[meds.findIndex((m) => m.nome === 'Paracetamol')].textContent.replace(/\s+/g, ' ');
      t('doses pediátricas: paracetamol mostra a dose por kg, as tomas e os máximos (e não mg nem ml de um doente)',
        /15 mg\/kg por toma/.test(par) && /4 \(de 6 em 6 h\)/.test(par) && /60 mg\/kg por dia/.test(par) && /3000 mg por dia/.test(par) && !/150 mg|3,8 ml|Limitado|SOAP|Copiar/.test(par));
      const ceti = cartoes[meds.findIndex((m) => m.nome === 'Cetirizina')].textContent.replace(/\s+/g, ' ');
      t('doses pediátricas: dose pela idade mostra as faixas, sem perguntar a idade', /2 a 5 anos: 2,5 mg por toma, 2 tomas por dia/.test(ceti) && /12 anos ou mais: 10 mg por toma, 1 toma por dia/.test(ceti));
      $('fcPedFiltro').value = 'ceti'; w.fcPedMostrarTabela();
      t('doses pediátricas: procurar pelo nome', [...lista.querySelectorAll('h3')].map((h) => h.textContent).join() === 'Cetirizina');
      $('fcPedFiltro').value = 'brufen'; w.fcPedMostrarTabela();
      t('doses pediátricas: procurar pela marca (brufen → ibuprofeno)', nomesVistos().length >= 1 && nomesVistos().every((n) => /^Ibuprofeno/.test(n)));
      // marcas de substâncias com outro nome na tabela (antes diziam «Não há doses»)
      const h3 = nomesVistos;
      $('fcPedFiltro').value = 'Augmentin'; w.fcPedMostrarTabela();
      t('doses pediátricas: procurar pela marca Augmentin dá as três amoxicilina + ácido clavulânico', h3().length === 3 && h3().every((n) => /^Amoxicilina \+ ácido clavulânico/.test(n)));
      $('fcPedFiltro').value = 'bactrim'; w.fcPedMostrarTabela();
      t('doses pediátricas: procurar pela marca Bactrim dá o cotrimoxazol', h3().join() === 'Cotrimoxazol (sulfametoxazol + trimetoprim)');
      t('doses pediátricas: a substância «amoxicilina» sozinha não apanha a associação', w.fcPedDaSubstancia({ nome: 'Amoxicilina + ácido clavulânico 4:1 (250 mg + 62,5 mg/5 ml)' }, new Set(['amoxicilina'])) === false
        && w.fcPedDaSubstancia({ nome: 'Amoxicilina' }, new Set(['amoxicilina'])) === true);
      $('fcPedFiltro').value = 'xptozol'; w.fcPedMostrarTabela();
      t('doses pediátricas: nome que não está na tabela diz que não há', /Não há doses de «xptozol»/.test(texto()) && !lista.querySelector('.fc-ped-cartao'));
      $('fcPedFiltro').value = ''; w.fcPedMostrarTabela();
      const vista = $('fcPedView').textContent;
      t('doses pediátricas: frases fixas (apoio à decisão, a quem se destina, sem marcação CE)', vista.includes('Apoio à decisão: não substitui o julgamento clínico. Verifique sempre as doses e confirme na fonte.')
        && vista.includes('Para médicos e outros profissionais de saúde; não se destina a doentes. Não tem marcação CE como dispositivo médico.') && !/não é (um )?dispositivo médico/i.test(html));
      t('doses pediátricas: o menu e os botões dizem só «Doses pediátricas»', [...d.querySelectorAll('[data-fc-ped-rotulo]')].length === 1 && [...d.querySelectorAll('[data-fc-ped-rotulo]')].every((el) => el.textContent === 'Doses pediátricas'));
      const faqPed = G('FAQ_DATA').find((f) => /Doses pediátricas/.test(f.q));
      t('doses pediátricas: a FAQ fala da tabela, sem peso nem contas, e volta a dar #doses-pediatricas', !!faqPed && /tabela para consulta/.test(faqPed.a) && /Não pede o peso nem faz contas/.test(faqPed.a) && /#doses-pediatricas/.test(faqPed.a) && !/suspens/.test(faqPed.a));
      // os valores são os da fonte citada, sem os acertar por outra calculadora
      const esq = (nome, ini, via) => meds.find((m) => m.nome === nome && (m.via || 'oral') === (via || 'oral')).esquemas.find((e) => e.indicacao.startsWith(ini));
      t('doses pediátricas: ficam os valores da fonte citada', esq('Paracetamol', 'Febre e dor, de 6/6 h').max_dia_mg === 3000 && esq('Paracetamol', 'Febre e dor, de 6/6 h').max_toma_mg === null && esq('Paracetamol', 'Febre e dor, de 8/8 h', 'retal').max_dia_mg_kg === 60
        && esq('Ibuprofeno', 'Febre e dor, de 8/8 h').max_dia_mg === null && esq('Cefaclor', 'Dose habitual').tomas_dia === 2 && esq('Cefuroxima axetil', 'Amigdalite').max_toma_mg === 125 && esq('Cefuroxima axetil', 'Amigdalite').max_dia_mg === 250
        && esq('Desloratadina', 'Rinite').faixas[0].idade_min_meses === 12 && meds.find((m) => m.nome === 'Cefaclor').apresentacoes.some((a) => a.mg === 125));
      t('doses pediátricas: sem notas internas na página', !/nota_interna/.test(html));
      w.showView('guideContentView');
    }
    // O cálculo continua ensaiado, para quando voltar a ser ligado: o formulário sai do <template> só com a constante a true
    w.DOSES_PED_CALCULADORA = true;
    const pede = (nome, indicacao, apr, peso, anos) => {
      w.fcPedAbrir();
      $('fcPedMed').value = String(meds.findIndex((m) => m.nome.startsWith(nome))); w.fcPedMedMudou();
      const m = meds[+$('fcPedMed').value];
      $('fcPedInd').value = String(m.esquemas.findIndex((e) => e.indicacao.startsWith(indicacao)));
      $('fcPedApr').value = String(apr || 0);
      $('fcPedPeso').value = peso == null ? '' : String(peso);
      $('fcPedAnos').value = anos == null ? '' : String(anos); $('fcPedMeses').value = '';
      w.fcPedCalcular();
      return $('fcPedResultado').textContent.replace(/\s+/g, ' ');
    };
    t('há dados das doses pediátricas', meds.length >= 30 && meds.every((m) => m.esquemas.length));
    t('só medicamentos à venda (sem cefalexina, trimetoprim isolado nem pirantel)', !meds.some((m) => /Cefalexina|^Trimetoprim|pirantel/.test(m.nome)));
    w.fcPedAbrir();
    t('desligada, ligada: o formulário da calculadora entrou na página', !!$('fcPedCalc') && !!$('fcPedPeso') && $('fcPedTabela').classList.contains('hidden'));
    const rc = pede('Cefuroxima', 'Amigdalite', 0, 20, 5);
    t('cefuroxima na amigdalite, 20 kg: limitada a 125 mg por toma', /125 mg por toma/.test(rc) && /máximo por toma/.test(rc));
    t('sem ranitidina nem domperidona', !meds.some((m) => /Ranitidina|Domperidona/.test(m.nome)));
    let r = pede('Paracetamol', 'Febre e dor, de 6/6 h', 0, 10, 2);
    t('paracetamol 10 kg: 150 mg por toma, 4 tomas (15 mg/kg de 6/6 h)', /150 mg por toma/.test(r) && /4 tomas/.test(r));
    t('paracetamol 40 mg/ml: 3,8 ml', /3[,.]8 ml/.test(r));
    r = pede('Paracetamol', 'Febre e dor, de 8/8 h', 0, 60, 14);
    t('paracetamol 60 kg: limitado a 3000 mg por dia (1000 mg por toma)', /Limitado ao máximo diário: 3.?000 mg\/dia/.test(r) && /1.?000 mg por toma/.test(r));
    r = pede('Amoxicilina', 'Otite média aguda', 0, 12, 2);
    t('amoxicilina na OMA, 12 kg: 480 mg por toma, 2 tomas', /480 mg por toma/.test(r) && /2 tomas/.test(r));
    r = pede('Cetirizina', 'Rinite', 0, null, 3);
    t('cetirizina aos 3 anos: dose fixa 2,5 mg, 2 tomas', /2[,.]5 mg por toma/.test(r) && /2 tomas/.test(r));
    r = pede('Cetirizina', 'Rinite', 0, null, null);
    t('dose por idade sem idade: pede a idade', /Escreva a idade/.test(r));
    r = pede('Prednisolona', 'Agudização de asma, criança', 0, 15, 4);
    t('sem número de tomas: mostra o total do dia', /15 a 30 mg por dia/.test(r) && !/por toma/.test(r));
    r = pede('Ibuprofeno', 'Febre e dor, de 8/8 h', 0, 4, 0.1);
    t('dose pelo peso: a idade não aparece e diz a partir de quando está prevista', /prevista a partir dos/.test(r)
      && $('fcPedIdadeA').classList.contains('hidden'));
    pede('Cetirizina', 'Rinite', 0, null, 3);
    t('dose pela idade: os campos da idade aparecem', !$('fcPedIdadeA').classList.contains('hidden'));
    r = pede('Cetirizina', 'Rinite', 0, null, 0.5);
    t('abaixo da idade prevista: avisa', /não está prevista abaixo|Sem dose definida/.test(r));
    $('fcPedBusca').value = 'ceti'; w.fcPedBuscaMudou();
    t('o medicamento escolhe-se a escrever o nome', meds[+$('fcPedMed').value].nome === 'Cetirizina');
    $('fcPedPeso').value = '12'; $('fcPedMed').value = String(meds.findIndex((m) => m.nome === 'Amoxicilina')); w.fcPedMedMudou();
    t('amoxicilina: pede a indicação antes de dar a dose', /Escolha a indicação/.test($('fcPedResultado').textContent) && !/por toma|por dia/.test($('fcPedResultado').textContent));
    $('fcPedInd').value = '1'; w.fcPedCalcular();
    t('escolhida a otite, dá a dose', /por toma|por dia/.test($('fcPedResultado').textContent));
    $('fcPedMed').value = String(meds.findIndex((m) => m.nome === 'Paracetamol')); w.fcPedMedMudou();
    t('paracetamol (a mesma indicação, outro horário) continua a dar logo a dose', /por toma/.test($('fcPedResultado').textContent));
    $('fcPedBusca').value = 'amoxicilina + ác'; w.fcPedBuscaMudou();
    t('com vários começados assim, pede para escolher', $('fcPedMed').value === '' && /Escolha o medicamento:/.test($('fcPedResultado').textContent));
    // nunca fica à vista a dose do medicamento anterior
    pede('Paracetamol', 'Febre', 0, 12, 2);
    t('(antes) há uma dose de paracetamol', /mg por toma|mg por dia/.test($('fcPedResultado').textContent));
    $('fcPedBusca').value = 'xptozol'; w.fcPedBuscaMudou();
    t('nome que não conhece: diz que não conhece e apaga a dose', /Não conheço «xptozol»/.test($('fcPedResultado').textContent) && !/por toma|por dia/.test($('fcPedResultado').textContent) && !$('fcPedInd').options.length);
    $('fcPedPeso').value = '14'; w.fcPedCalcular();
    t('mudar o peso depois não traz a dose antiga de volta', /Não conheço/.test($('fcPedResultado').textContent));
    $('fcPedBusca').value = 'brufen'; w.fcPedBuscaMudou();
    t('marca: diz a substância e não mostra dose', /«brufen» é uma marca/.test($('fcPedResultado').textContent) && /Ibuprofeno/.test($('fcPedResultado').textContent) && !/por toma/.test($('fcPedResultado').textContent));
    $('fcPedResultado').querySelector('button').click();
    t('carregar na substância mostra a dose dela', meds[+$('fcPedMed').value].nome === 'Ibuprofeno' && $('fcPedBusca').value === 'Ibuprofeno' && /por toma/.test($('fcPedResultado').textContent));
    $('fcPedBusca').value = ''; w.fcPedBuscaMudou();
    t('sem nome escrito não há dose', /Escreva o nome/.test($('fcPedResultado').textContent));
    $('fcPedPeso').value = '';
    t('o medicamento é o 1.º campo e o peso o 2.º', [...doc.querySelectorAll('#fcPedCalc .fc-form input')].map((i) => i.id).slice(0, 2).join() === 'fcPedBusca,fcPedPeso');

    // aviso igual em todas as ferramentas que calculam, na análise e na FAQ
    {
      const AVISO = 'Apoio à decisão: não substitui o julgamento clínico. Verifique sempre os cálculos e confirme na fonte.';
      t('aviso de apoio à decisão por baixo do resultado (doses pediátricas, estatinas) e na antibioterapia',
        ['fcPedResultado', 'fcEstResultado', 'fcAtbFonte'].every((id) => { const p = $(id).nextElementSibling; return !!p && p.classList.contains('fc-apoio') && p.textContent === AVISO; }));
      t('doses pediátricas: um só aviso (sem o antigo «Confirme sempre a dose»)', !/Confirme sempre a dose/.test(html));
      t('o mesmo aviso no fim da análise da guia e na FAQ das ferramentas', (html.split(AVISO).length - 1) === 5);
      t('Sobre → Aviso: a quem se destina e sem marcação CE', html.includes('Para médicos e outros profissionais de saúde; não se destina a doentes. Não tem marcação CE como dispositivo médico.'));
      t('Contacto: pede que se diga um erro num cálculo ou num valor', /erro num cálculo ou num valor/.test($('contactView').textContent) && /Não envie nomes/.test($('contactView').textContent));
      t('STOPP/START: o crédito da análise não diz «parcial» e bate certo com o «Sobre»', !/implementação parcial/.test(html) && /Estão incluídos os 190, 3 deles/.test(html) && /incluídos os 190 critérios da versão 3: 133 STOPP e\s+57 START/.test(html) && /inclui os 190 critérios da versão 3\./.test(html) && !/188 dos 190|189 critérios|5[56] START|55 dos 57|[Cc]onteúdo clínico (dos critérios )?não/.test(html));
    }
    // não há botão «Copiar para o SOAP»; a duração fica dentro da caixa
    pede('Amoxicilina', 'Otite média aguda', 0, 12, 2);
    t('já não há o botão «Copiar para o SOAP»', !$('fcPedSoapBtn') && !/SOAP/.test($('fcPedResultado').textContent) && typeof w.fcPedLinhaSoap === 'undefined');
    {
      const caixa = $('fcPedResultado').querySelector('.fc-resultado'), dur = caixa && caixa.querySelector('.fc-duracao');
      t('«Durante 5 a 7 dias» está dentro da caixa da posologia, na última linha',
        !!dur && dur.textContent === 'Durante 5 a 7 dias.' && dur === caixa.lastElementChild);
      t('a duração não se repete nas notas fora da caixa', ![...$('fcPedResultado').querySelectorAll('.fc-bloco')].some((p) => /durante 5 a 7 dias/i.test(p.textContent)));
    }
    pede('Paracetamol', 'Febre e dor, de 6/6 h', 0, 10, 2);
    t('sem duração nos dados, a caixa não mostra dias', !$('fcPedResultado').querySelector('.fc-duracao'));
    t('notas: tira-se só a duração (o resto fica)', w.fcPedNotasSemDuracao('Durante 7 dias.', 'durante 7 dias') === ''
      && w.fcPedNotasSemDuracao('Durante 5 a 7 dias. Para crianças de 8 a 40 kg.', 'durante 5 a 7 dias') === 'Para crianças de 8 a 40 kg.'
      && w.fcPedNotasSemDuracao('De 12/12 h, durante 10 dias.', 'durante 10 dias') === 'De 12/12 h.'
      && w.fcPedNotasSemDuracao('Dar às refeições.', undefined) === 'Dar às refeições.');
    t('só há «duracao» onde as notas do esquema falam em dias ou dose única (não se inventam dias)',
      meds.every((m) => m.esquemas.every((e) => !e.duracao || /\d+ dias|única|1 só dia/i.test(e.notas || ''))));
    // copiar (usado noutros botões): pela área de transferência e, sem ela, pela caixa de texto escondida
    {
      const aviso = d.createElement('span');
      let copiado = null;
      Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { copiado = x; } } });
      await w.fcCopiar('linha um', aviso);
      t('copia pela área de transferência e mostra «Copiado»', copiado === 'linha um' && aviso.textContent === 'Copiado');
      Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: undefined });
      let pelaCaixa = null;
      d.execCommand = (cmd) => { const ta = d.querySelector('textarea[aria-hidden="true"]'); pelaCaixa = cmd === 'copy' && ta ? ta.value : null; return true; };
      aviso.textContent = '';
      await w.fcCopiar('linha de teste', aviso);
      t('sem a área de transferência, copia pela caixa escondida (e tira-a)', pelaCaixa === 'linha de teste' && aviso.textContent === 'Copiado' && !d.querySelector('textarea[aria-hidden="true"]'));
      delete d.execCommand;
    }

    w.fcEstAbrir();
    $('fcEstUnidade').value = 'mg'; $('fcEstLdl').value = '160'; $('fcEstRisco').value = 'alto'; $('fcEstAtual').value = '';
    w.fcEstCalcular();
    t('estatinas: LDL 160 em risco alto pede 56% de redução', /56\s*%/.test($('fcEstResultado').textContent));
    t('as fontes das estatinas estão citadas', /Law|ESC/.test($('fcEstFontes').textContent));
    const linhasEst = () => [...$('fcEstResultado').querySelectorAll('tbody tr')];
    t('só aparecem as doses que chegam ao alvo', linhasEst().length > 0 && linhasEst().every((tr) => tr.querySelector('.fc-ok')));
    t('com o preço mais barato por comprimido', linhasEst().some((tr) => /\d,\d\d €/.test(tr.cells[5].textContent)));
    const precos = linhasEst().flatMap((tr) => [tr.cells[5], tr.cells[6]]).filter((td) => td.classList.contains('fc-preco'));
    t('preço: PVP numa linha e «utente» noutra, sem se colarem', precos.length > 0 && precos.every((td) => {
      const [pvp, ut] = td.querySelectorAll('span');
      return /^\d+,\d\d €$/.test(pvp.textContent) && /^utente \d+,\d\d €$/.test(ut.textContent) && !/€utente/.test(td.textContent);
    }));
    t('preços sempre com 2 casas decimais (0,10 € e não 0,1 €)', G('fcEuro')(0.1) === '0,10 €' && G('fcEuro')(0.064) === '0,06 €');
    const quantas = linhasEst().length;
    $('fcEstTodas').checked = true; w.fcEstCalcular();
    t('«Mostrar todas» mostra também as que não chegam', linhasEst().length > quantas && linhasEst().some((tr) => !tr.querySelector('.fc-ok')));
    {
      // «Ordenar por: Preço | Redução do LDL»: só muda a ordem das linhas
      const R = $('fcEstResultado');
      const botao = (o) => R.querySelector(`[data-ordem="${o}"]`);
      const ler = () => linhasEst().map((tr) => { const p = tr.querySelector('.fc-preco-pvp'); return { html: tr.outerHTML, r: parseInt(tr.cells[1].textContent, 10), p: p ? Number(p.textContent.replace(' €', '').replace(',', '.')) : Infinity }; });
      const emOrdem = (L, antes) => L.length > 1 && L.every((x, i) => !i || antes(L[i - 1], x));
      const porPreco = (a, b) => a.p < b.p || (a.p === b.p && a.r >= b.r);
      const porReducao = (a, b) => a.r > b.r || (a.r === b.r && a.p <= b.p);
      const semTabela = () => { const c = R.cloneNode(true); c.querySelectorAll('tbody, .fc-ordenar').forEach((e) => e.remove()); return c.innerHTML; };
      const porCatalogo = () => { const nomes = G('FC_ESTATINAS').estatinas.flatMap((e) => e.doses.map(([dose]) => `${e.nome} ${dose} mg`)); return linhasEst().length === nomes.length && linhasEst().every((tr, i) => tr.cells[0].textContent.startsWith(nomes[i])); };
      t('estatinas: ao abrir, por estatina e dose, sem nenhum botão marcado', porCatalogo() && ['preco', 'reducao'].every((o) => botao(o).getAttribute('aria-pressed') === 'false' && !botao(o).classList.contains('fc-ativo')));
      const FRASE = 'O preço com ezetimiba é o da associação (um só comprimido); «—»: sem preço na lista. O ácido bempedoico não entra em nenhum dos preços.', CIMA = 'Por ordem do preço da estatina sozinha. ' + FRASE;
      t('estatinas: a nota explica o preço com ezetimiba, e a frase antiga saiu', R.textContent.includes(FRASE) && !/só o da estatina|sem ezetimiba nem/.test(R.textContent));
      {
        // cada preço com ezetimiba é o da associação mais barata da base com essa estatina, nessa dose, e ezetimiba 10 mg; sem ela, «—»
        const maus = []; let com = 0, sem = 0;
        linhasEst().forEach((tr) => {
          const [, nome, dose] = /^(\S+) (\d+) mg/.exec(tr.cells[0].textContent), alvo = G('MEDS_BY_KEY').get(nome.toLowerCase() + ' + ezetimiba');
          const pvps = (alvo ? alvo.apres : []).filter((a) => a[2] === `${dose} mg + 10 mg` && a[4]).map((a) => a[4] / parseInt(a[3], 10));
          const certo = pvps.length ? G('fcEuro')(Math.min(...pvps)) : '—', visto = (tr.cells[6].querySelector('.fc-preco-pvp') || tr.cells[6]).textContent;
          pvps.length ? com++ : sem++; if (certo !== visto) maus.push(`${nome} ${dose}: ${visto} em vez de ${certo}`);
        });
        t(`estatinas: preço com ezetimiba igual ao da base (${com} com preço, ${sem} sem): ` + maus.join('; '), com >= 10 && sem >= 5 && !maus.length);
        t('estatinas: a sinvastatina 40 com ezetimiba não usa o preço da de 20 nem o da estatina sozinha', G('fcEstPreco')('Sinvastatina', 40, true) !== G('fcEstPreco')('Sinvastatina', 40) && G('fcEstPreco')('Pravastatina', 40, true) === null && G('fcEstPreco')('Rosuvastatina', 80, true) === null);
      }
      const ondeFrase = () => [...R.querySelectorAll('p')].filter((p) => p.textContent.includes(FRASE)).map((p) => (p.previousElementSibling.matches('.fc-ordenar') && p.nextElementSibling.matches('.fc-tabela') && p.textContent === CIMA && !p.matches('.fc-nada') ? 'cima' : p.matches('.fc-tabela + .fc-nada') ? 'fim' : '?')).join();
      t('estatinas: sem ordem escolhida, a frase do preço está só no fim', ondeFrase() === 'fim');
      const antes = ler(), resto = semTabela();
      botao('preco').focus(); botao('preco').click();
      const depois = ler();
      t('estatinas: por preço, do mais barato para o mais caro; nos empates, a maior redução primeiro', emOrdem(depois, porPreco));
      t('estatinas: quem não tem preço vai para o fim', depois.some((x) => x.p === Infinity) && depois.slice(depois.findIndex((x) => x.p === Infinity)).every((x) => x.p === Infinity));
      t('estatinas: ordenar não muda linhas, valores nem textos', resto.replace(FRASE + ' ', '') === semTabela().replace(`<p class="text-sm mb-2">${CIMA}</p>`, '') && depois.map((x) => x.html).sort().join('') === antes.map((x) => x.html).sort().join('') && depois.map((x) => x.html).join('') !== antes.map((x) => x.html).join(''));
      t('estatinas: o botão escolhido fica marcado e o teclado não perde o lugar', botao('preco').getAttribute('aria-pressed') === 'true' && botao('reducao').getAttribute('aria-pressed') === 'false' && d.activeElement === botao('preco'));
      t('estatinas: por preço, a frase do preço passa para junto dos botões e não se repete no fim', ondeFrase() === 'cima');
      $('fcEstLdl').value = '165'; $('fcEstTodas').checked = false; w.fcEstCalcular();
      t('estatinas: LDL 165 por preço: a 1.ª linha só chega com as associações e a frase está em cima', !linhasEst()[0].cells[2].textContent.includes('✓') && linhasEst()[0].cells[4].textContent.includes('✓') && ondeFrase() === 'cima');
      t('estatinas: a ordem escolhida mantém-se quando se muda o LDL', emOrdem(ler(), porPreco));
      botao('reducao').click();
      t('estatinas: por redução do LDL, da maior para a menor; nos empates, o mais barato primeiro', emOrdem(ler(), porReducao));
      t('estatinas: por redução, a frase do preço volta ao fim', ondeFrase() === 'fim');
      t('estatinas: a escolha diz só «Ordenar por», «Preço» e «Redução do LDL»', R.querySelector('.fc-ordenar').textContent === 'Ordenar porPreçoRedução do LDL' && [...R.querySelectorAll('.fc-ordenar button')].every((b) => b.type === 'button'));
      $('fcEstLdl').value = '160';
    }
    {
      // o número mostrado e o ✓ nunca se contradizem: antes, 69,6 aparecia «70 mg/dL ✓» com alvo «< 70»
      const n = (s) => parseFloat(s.replace(',', '.')), guardar = ['fcEstLdl', 'fcEstRisco', 'fcEstUnidade'].map((id) => [id, $(id).value]);
      const mmol = [...$('fcEstUnidade').options].map((o) => o.value).find((v) => v === 'mmol'), mg = [...$('fcEstUnidade').options].map((o) => o.value).find((v) => v !== 'mmol');
      let mal = 0, vistas = 0; $('fcEstTodas').checked = true;
      for (const [un, valores] of [[mg, Array.from({ length: 24 }, (_, i) => 53 + i * 11)], [mmol, [1.37, 2.07, 2.63, 3.4, 4.94, 5.57, 7.25]]]) for (const r of [...$('fcEstRisco').options].map((o) => o.value)) for (const v of valores) {
        $('fcEstUnidade').value = un; $('fcEstRisco').value = r; $('fcEstLdl').value = String(v).replace('.', ','); w.fcEstCalcular();
        const alvo = [...$('fcEstResultado').querySelectorAll('.fc-sub')].map((x) => x.textContent).find((x) => /^Alvo/.test(x)), A = n(/LDL < ([\d,]+)/.exec(alvo)[1]), H = /≤ ([\d,]+) m/.exec(alvo);
        linhasEst().forEach((tr) => [2, 3, 4].forEach((i) => { const x = tr.cells[i].textContent, m = n(x); vistas++; if ((m < A && (!H || m <= n(H[1]))) !== x.includes('✓')) mal++; }));
      }
      t('estatinas: o LDL mostrado e o ✓ nunca se contradizem', vistas > 5000 && mal === 0);
      $('fcEstUnidade').value = mg; $('fcEstRisco').value = 'moderado'; $('fcEstLdl').value = '175'; w.fcEstCalcular();   // alvo < 100; 175 menos 43% = 99,75
      t('estatinas: 99,75 com alvo «< 100» mostra «99,8 ✓», e não «100 ✓»', linhasEst().find((tr) => tr.cells[0].textContent.startsWith('Rosuvastatina 10 mg')).cells[2].textContent === '99,8 mg/dL ✓');
      // o cabeçalho segue a mesma regra do ✓: com o LDL igual ao alvo («<») ainda falta reduzir, e nunca «0%»
      const atualAntes = $('fcEstAtual').value; $('fcEstTodas').checked = false;
      const atorva20 = [...$('fcEstAtual').options].find((o) => o.textContent === 'Atorvastatina 20 mg');
      const iE = G('FC_ESTATINAS').estatinas.findIndex((e) => e.nome === 'Atorvastatina'), red = G('FC_ESTATINAS').estatinas[iE].doses.find((x) => x[0] === 20)[1];
      const trat = (b) => String(b * (100 - red) / 100).replace('.', ',');   // o LDL de hoje que corresponde a b sem tratamento
      const cab = (un, r, ldl, toma) => { $('fcEstUnidade').value = un; $('fcEstRisco').value = r; $('fcEstLdl').value = ldl; $('fcEstAtual').value = toma || ''; w.fcEstCalcular(); return $('fcEstResultado').querySelector('.fc-grande').textContent; };
      const falta1 = (x) => x === '1% de redução necessária em relação ao valor sem tratamento', noAlvo = (x) => x === 'Já está no alvo sem tratamento';
      for (const [nome, certo, ...caso] of [
        ['LDL 100 com alvo < 100', falta1, mg, 'moderado', '100'], ['LDL 100,3 com alvo < 100', falta1, mg, 'moderado', '100,3'], ['LDL 99 com alvo < 100', noAlvo, mg, 'moderado', '99'],
        ['LDL 116 no baixo risco', falta1, mg, 'baixo', '116'], ['LDL 115 no baixo risco', noAlvo, mg, 'baixo', '115'],
        ['2,59 mmol/L com alvo < 2,59', falta1, mmol, 'moderado', '2,59'], ['2,58 mmol/L com alvo < 2,59', noAlvo, mmol, 'moderado', '2,58'], ['3,00 mmol/L no baixo risco', falta1, mmol, 'baixo', '3,00'], ['2,99 mmol/L no baixo risco', noAlvo, mmol, 'baixo', '2,99'],
        ['em tratamento, 100 sem tratamento', falta1, mg, 'moderado', trat(100), atorva20.value], ['em tratamento, 99 sem tratamento', noAlvo, mg, 'moderado', trat(99), atorva20.value],
      ]) { const x = cab(...caso); t(`estatinas: cabeçalho, ${nome}: ${certo === falta1 ? 'falta 1%' : 'já está no alvo'}`, certo(x) && linhasEst().length > 0); }
      let incoerentes = 0;
      for (const [un, de, passo] of [[mg, 50, 0.7], [mmol, 1.3, 0.01]]) for (const r of [...$('fcEstRisco').options].map((o) => o.value)) for (const toma of ['', atorva20.value]) for (let i = 0; i < 110; i++) {
        const x = cab(un, r, (de + i * passo).toFixed(2).replace('.', ','), toma);
        const mostraTabela = linhasEst().length > 0, semSaida = /Nenhuma estatina/.test($('fcEstResultado').textContent);
        if (/^0%/.test(x) || mostraTabela === semSaida || (noAlvo(x) && !linhasEst().every((tr) => tr.cells[2].textContent.includes('✓')))) incoerentes++;
      }
      t('estatinas: nunca «0%», e «Já está no alvo» só quando todas as doses têm ✓', incoerentes === 0);
      $('fcEstAtual').value = atualAntes;
      guardar.forEach(([id, v]) => { $(id).value = v; }); $('fcEstTodas').checked = false; w.fcEstCalcular();
    }
    $('fcEstTodas').checked = false;
    // volta a desligar a calculadora: o formulário sai da página e fica só a tabela, como no site
    w.DOSES_PED_CALCULADORA = false;
    $('fcPedCalc').remove();
    w.fcPedAbrir();
    t('calculadora desligada outra vez: sem campo de peso nem cálculo', semPesoNemCalculo() && !$('fcPedTabela').classList.contains('hidden'));
  }
  secao('23. Ferramentas: guia de antibioterapia');
  {
    const w = win, $ = (id) => doc.getElementById(id);
    w.fcAtbAbrir();
    t('guia com 45 temas', G('FC_ATB_LISTA').filter((x) => x.tipo === 'tema').length === 45);
    t('a fonte está citada (ISBN e autorização)', /978-989-8436-32-0/.test($('fcAtbFonte').textContent) && /Reprodução autorizada/.test($('fcAtbFonte').textContent));
    $('fcAtbBusca').value = 'cistite'; w.fcAtbLista();
    const itens = [...$('fcAtbLista').querySelectorAll('button')];
    t('a pesquisa encontra a cistite', itens.length > 0 && itens.some((b) => /cistite/i.test(b.textContent)));
    itens.find((b) => /cistite/i.test(b.textContent)).click();
    const tx = $('fcAtbConteudo').textContent;
    t('o tema mostra a 1.ª linha, sem as páginas do guia', /1\.ª linha/.test(tx) && !/pág\. \d+ do guia/.test(tx) && /Fosfomicina|Nitrofuranto/i.test(tx));
    w.fcAtbGrupoMudou('crianca');
    t('o filtro «Criança» esconde os grupos de adultos', ![...$('fcAtbConteudo').querySelectorAll('.fc-grupo-nome')].some((n) => /^Adulto/.test(n.textContent)));
    w.fcAtbGrupoMudou('todos');
    t('as dúvidas da transcrição não aparecem a quem usa', !G('FC_ATB_LISTA').some((x) => (x.t.grupos || []).some((g) => g.duvida && $('fcAtbConteudo').textContent.includes(g.duvida))));
    // nenhum tema sem as observações do guia (a rinossinusite tem 9)
    const semNota = [];
    G('FC_ATB_LISTA').forEach(({ t: tema }) => {
      const nums = (o) => new Set([...JSON.stringify(o, (k, v) => (k === 'duvida' || k === 'bibliografia' ? undefined : v)).matchAll(/\(?\b(\d{1,2})\)/g)].map((m) => m[1]));
      const doTema = [].concat(tema.observacoes || []), dosGrupos = (tema.grupos || []).flatMap((g) => g.observacoes || []);
      const notas = nums([...doTema, ...dosGrupos]);
      const citados = nums({ ...tema, observacoes: undefined, grupos: (tema.grupos || []).map((g) => ({ ...g, observacoes: undefined })) });
      [...citados].filter((n) => !notas.has(n)).forEach((n) => semNota.push(`${tema.titulo} (${n})`));
    });
    t('todos os números citados no guia têm a sua observação' + (semNota.length ? ': ' + semNota.join('; ') : ''), semNota.length === 0);
    w.fcAtbMostrar(G('FC_ATB_LISTA').find((x) => /^Rinossinusite/.test(x.t.titulo)).id);
    const obsRino = [...$('fcAtbConteudo').querySelectorAll('.fc-obs')].pop();
    t('a rinossinusite mostra as 9 observações, com título', /^Observações/.test(obsRino.textContent) && obsRino.querySelectorAll('p').length === 9 && /Referenciação Hospitalar/.test(obsRino.textContent));
    const g1 = G('FC_ATB').grafico1, tabG1 = $('fcAtbConteudo').querySelector('.fc-g1');
    t('o Gráfico 1 (alergia cruzada) é simétrico e tem 19 × 19', g1.linhas.length === 19 && g1.antibioticos.length === 19
      && g1.linhas.every((l, i) => l.length === 19 && l[i] === '-' && [...l].every((c, j) => c === g1.linhas[j][i])));
    const casaG1 = (a, b) => { const n = g1.antibioticos.map((x) => x[0].replace(/\*/g, '')); return tabG1.querySelectorAll('tbody tr')[n.indexOf(a)].querySelectorAll('td')[n.indexOf(b)].textContent; };
    t('a rinossinusite mostra o Gráfico 1 com as casas certas', !!tabG1 && casaG1('Amoxicilina', 'Cefuroxima') === '✓' && casaG1('Amoxicilina', 'Penicilina') === 'X4' && casaG1('Cefuroxima', 'Ceftriaxona') === 'X1');
    const comG1 = G('FC_ATB_LISTA').filter((x) => { w.fcAtbMostrar(x.id); return !!$('fcAtbConteudo').querySelector('.fc-g1'); }).map((x) => x.t.titulo);
    t('o Gráfico 1 aparece nos 25 temas que falam de alergia a beta-lactâmicos', comG1.length === 25
      && ['Rinossinusite', 'Amigdalo', 'Mordedura', 'Infeção em úlcera', 'Sífilis', 'Mastite'].every((n) => comG1.some((x) => x.startsWith(n))));
    t('o Gráfico 1 não aparece onde só se fala de outras alergias', !comG1.some((x) => /^(Diarreia|Cistite|Conjuntivite)/.test(x)));
    $('fcAtbBusca').value = ''; w.fcAtbLista();
    const capIST = [...$('fcAtbCaps').querySelectorAll('button')].find((b) => b.textContent === 'IST');
    t('há um botão por capítulo de infeções (mais Todos), sem introdução nem anexos', $('fcAtbCaps').querySelectorAll('button').length === 8 && !!capIST
      && !G('FC_ATB_LISTA').some((x) => /Antes de prescrever|Anexos/.test(x.cap)));
    capIST.click();
    const caps = [...$('fcAtbLista').querySelectorAll('.fc-cap')].map((li) => li.textContent);
    t('o filtro por capítulo mostra só esse capítulo', caps.length === 1 && /Sexualmente/.test(caps[0]));
    w.fcAtbCapMudou('');
    t('«Todos» volta a mostrar tudo', $('fcAtbLista').querySelectorAll('.fc-cap').length === 7);
  }
  secao('24. Estatinas: Friedewald, pitavastatina e lovastatina');
  {
    const w = win, $ = (id) => doc.getElementById(id);
    w.fcEstAbrir();
    {
      const L = G('FC_ATB_LISTA');
      const comVisto = L.filter((x) => { w.fcAtbMostrar(x.id); const c = $('fcAtbConteudo').cloneNode(true); c.querySelectorAll('.fc-g1').forEach((e) => e.remove()); return c.textContent.includes('✓'); });
      t('antibioterapia: sem «✓» soltos da cópia do PDF', comVisto.length === 0);
      w.fcAtbMostrar(L.find((x) => /✓ pneumoniae/.test(x.t.microrganismos || '')).id);
      t('antibioterapia: espécies entre parênteses', /Streptococcus \(pneumoniae, pyogenes\)/.test($('fcAtbConteudo').textContent));
      $('fcEstLdl').value = '160'; $('fcEstTodas').checked = true; w.fcEstCalcular();
      t('estatinas: o ⚠ da lovastatina 40 mg diz porquê, por escrito', /Lovastatina 40 mg.*⚠ À venda só há comprimidos de 20 mg/.test($('fcEstResultado').textContent));
      $('fcEstTodas').checked = false; $('fcEstLdl').value = '';
    }
    const opcoes = [...$('fcEstAtual').options].map((o) => o.textContent);
    t('pitavastatina e lovastatina na lista', opcoes.includes('Pitavastatina 2 mg') && opcoes.includes('Lovastatina 40 mg'));
    $('fcEstUnidade').value = 'mg'; $('fcEstCT').value = '220'; $('fcEstHDL').value = '50'; $('fcEstTG').value = '150';
    w.fcEstFriedewald();
    t('Friedewald: 220 − 50 − 150/5 = 140 mg/dL', /140 mg\/dL/.test($('fcEstFriedRes').textContent));
    w.fcEstUsarFried();
    t('«Usar este valor» passa o LDL para a calculadora', $('fcEstLdl').value === '140');
    $('fcEstTG').value = '450'; w.fcEstFriedewald();
    t('com triglicerídeos acima de 400 avisa que a fórmula não serve', /não serve/.test($('fcEstFriedRes').textContent));
    $('fcEstUnidade').value = 'mmol'; $('fcEstCT').value = '5,5'; $('fcEstHDL').value = '1,3'; $('fcEstTG').value = '2,2';
    w.fcEstFriedewald();
    t('Friedewald em mmol/L: 5,5 − 1,3 − 2,2/2,2 = 3,2', /3,2 mmol\/L/.test($('fcEstFriedRes').textContent));
    $('fcEstUnidade').value = 'mg';
  }
  secao('25. A barra do MGF+ abre cada ferramenta pelo endereço');
  {
    const abrir = (url) => new Promise((resolve) => {
      const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url });
      setTimeout(() => resolve(d.window), 600);
    });
    for (const [hash, vista] of [['#antibioterapia', 'fcAtbView'], ['#doses-pediatricas', 'fcPedView'], ['#estatinas', 'fcEstView'],
        ['#opioides', 'fcOpiView'], ['#antidepressivos', 'fcAntView']]) {
      const w2 = await abrir('https://pempal.mgfmais.pt/pempal.html' + hash);
      t(`${hash} abre a ferramenta`, !w2.document.getElementById(vista).classList.contains('hidden') && w2.document.getElementById('guideContentView').classList.contains('hidden'));
      if (vista === 'fcPedView') t('#doses-pediatricas: abre a pesquisa, sem campo de peso', /Escreva o nome ou a marca/.test(w2.document.getElementById('fcPedLista').textContent) && !w2.document.getElementById('fcPedPeso') && !w2.document.getElementById('fcPedCalc'));
      w2.close();
    }
    const w3 = await abrir('https://pempal.mgfmais.pt/pempal.html#outra-coisa');
    t('outro endereço abre a guia, como sempre', !w3.document.getElementById('guideContentView').classList.contains('hidden'));
    w3.close();
  }
  secao('26. Aspeto: Claro / Escuro / Automático');
  {
    const iScript = html.indexOf('window.aplicarTema'), iStyle = html.indexOf('<style'), iBody = html.indexOf('<body');
    t('o aspeto aplica-se no <head>, antes do estilo e da página (sem piscar)', iScript > 0 && iScript < iStyle && iScript < iBody);
    const abrir = (prep) => new Promise((resolve) => {
      const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.pages.dev/pempal',
        beforeParse(w) { w.alert = () => {}; if (prep) prep(w); } });
      setTimeout(() => resolve(d.window), 300);
    });
    const w1 = await abrir();
    const raiz = w1.document.documentElement, opcao = (t) => w1.document.querySelector(`[data-tema-opcao="${t}"]`);
    t('por omissão fica «Automático» (o jsdom não diz escuro, logo claro)', !raiz.classList.contains('escuro') && opcao('auto').getAttribute('aria-pressed') === 'true'
      && opcao('claro').getAttribute('aria-pressed') === 'false' && w1.localStorage.getItem('pempal.tema') === null);
    t('o menu tem Claro, Escuro e Automático', ['claro', 'escuro', 'auto'].every((x) => !!opcao(x) && opcao(x).closest('#hamburgerMenu'))
      && opcao('claro').textContent === 'Claro' && opcao('escuro').textContent === 'Escuro' && opcao('auto').textContent === 'Automático');
    w1.document.getElementById('hamburgerBtn').click();
    opcao('escuro').click();
    t('«Escuro» escurece logo e fica guardado', raiz.classList.contains('escuro') && w1.localStorage.getItem('pempal.tema') === 'escuro'
      && opcao('escuro').getAttribute('aria-pressed') === 'true' && opcao('claro').getAttribute('aria-pressed') === 'false');
    t('escolher o aspeto não fecha o menu', !w1.document.getElementById('hamburgerMenu').classList.contains('hidden'));
    opcao('claro').click();
    t('«Claro» volta ao normal', !raiz.classList.contains('escuro') && w1.localStorage.getItem('pempal.tema') === 'claro');
    w1.close();
    const w2 = await abrir((w) => w.localStorage.setItem('pempal.tema', 'escuro'));
    t('a escolha guardada aplica-se ao abrir', w2.document.documentElement.classList.contains('escuro'));
    w2.close();
    const sistema = (escuro) => (w) => { w.localStorage.setItem('pempal.tema', 'auto'); w.matchMedia = () => ({ matches: escuro, addEventListener() {} }); };
    const w3 = await abrir(sistema(true)), w4 = await abrir(sistema(false));
    t('«Automático» segue o sistema', w3.document.documentElement.classList.contains('escuro') && !w4.document.documentElement.classList.contains('escuro'));
    w3.close(); w4.close();
    const nunca = (escuro) => (w) => { w.matchMedia = () => ({ matches: escuro, addEventListener() {} }); };
    const w5 = await abrir(nunca(true)), w6 = await abrir(nunca(false));
    t('sem escolha guardada, segue o sistema (escuro se o aparelho estiver escuro)', w5.document.documentElement.classList.contains('escuro') && !w6.document.documentElement.classList.contains('escuro'));
    w5.close(); w6.close();
    const w7 = await abrir((w) => { w.localStorage.setItem('pempal.tema', 'claro'); w.matchMedia = () => ({ matches: true, addEventListener() {} }); });
    t('«Claro» guardado fica claro mesmo com o aparelho escuro', !w7.document.documentElement.classList.contains('escuro') && w7.document.querySelector('[data-tema-opcao="claro"]').getAttribute('aria-pressed') === 'true');
    w7.close();
    const escuro = (/<style id="estilo-escuro">([\s\S]*?)<\/style>/.exec(html) || [])[1] || '';
    t('o estilo escuro vem depois do Tailwind e só no ecrã (a impressão não muda)', html.indexOf('id="estilo-escuro"') > html.indexOf('<!-- tailwind:fim -->') && /@media screen/.test(escuro));
    t('o estilo escuro cobre as ferramentas, as tabelas e o que é novo',
      ['.fc-resultado', '.fc-tabela th', '.fc-tabela td', '.fc-campo', '.fc-botao', '.fc-preco-ut', '.fc-copiado', '.nv-lembrar', '.nv-dica', '.modal-card', '.bg-white', '.text-gray-500', '.fce {']
        .every((c) => escuro.includes('html.escuro ' + c)));
  }

  secao('27. PEMPal para Windows e «Passar para a PEM»');
  {
    const abrir = (url) => new Promise((resolve) => {
      const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url });
      setTimeout(() => resolve(d.window), 600);
    });
    const w1 = await abrir('https://pempal.mgfmais.pt/pempal#instalar');
    const janela = w1.document.getElementById('windowsModal');
    t('#instalar abre a janela do PEMPal para Windows', !janela.classList.contains('hidden'));
    const ligacao = janela.querySelector('a[href]');
    t('a descarga é o PEMPal.zip do GitHub do MGF+, sempre no mesmo endereço', ligacao.getAttribute('href') === 'https://github.com/RMalha/MGFMais/releases/download/PEMPal/PEMPal.zip');
    t('a janela diz o que o programa faz e que não precisa do MGF+', /Medicamentos por levantar/.test(janela.textContent) && /Histórico de receitas/.test(janela.textContent) && /Não precisa do MGF\+/.test(janela.textContent));
    w1.close();
    const w2 = await abrir('https://pempal.mgfmais.pt/pempal');
    t('sem #instalar a janela fica fechada e está no menu', w2.document.getElementById('windowsModal').classList.contains('hidden')
      && /mostrarPempalWindows\(\)/.test(w2.document.getElementById('hamburgerMenu').innerHTML));
    let avisado = '';
    w2.alert = (m) => { avisado = m; };
    await w2.eval('passarParaAPem()');
    t('guia vazia: avisa e não copia nada', /não tem medicamentos/.test(avisado) && w2.document.getElementById('passarPemModal').classList.contains('hidden'));
    let copiado = null;
    Object.defineProperty(w2.navigator, 'clipboard', { value: { writeText: async (x) => { copiado = x; } }, configurable: true });
    w2.eval(`medications.push({id:901, key:'atorvastatina', dci:'Atorvastatina', comp:['atorvastatina'], nome:'Atorvastatina  Inventada', forma:'Comprimido revestido por película', doseTxt:'20 mg', put:1,
      jejum:'', peqAlmoco:'', almoco:'', lanche:'', jantar:'', deitar:'1', sos:'', notes:''},
      {id:902, key:'amlodipina + atorvastatina', dci:'Amlodipina + Atorvastatina', comp:['amlodipina','atorvastatina'], nome:'Trinalion', forma:'Comprimido', doseTxt:'5 mg + 20 mg', put:1,
      jejum:'', peqAlmoco:'1', almoco:'', lanche:'', jantar:'1/2', deitar:'', sos:'', notes:'Vigiar edemas'})`);
    w2.document.getElementById('patientName') && (w2.document.getElementById('patientName').value = 'NOME DO UTENTE');
    await w2.eval('passarParaAPem()');
    const linhas = String(copiado || '').split('\n');
    let lista = null;
    try { lista = JSON.parse(linhas.slice(1).join('\n')).medicamentos; } catch (e) { lista = null; }
    t('copia a lista com a marca que o Ajudante PEM espera', linhas[0] === 'PEMPal>PEM 1' && Array.isArray(lista) && lista.length === 2);
    t('cada medicamento com a substância, a dose e as tomas por extenso', !!lista && lista[0].dci === 'Atorvastatina' && lista[0].dose === '20 mg' && lista[0].tomas === '1 ao deitar'
      && lista[0].nome === 'Atorvastatina Inventada' && lista[1].dci === 'Amlodipina + Atorvastatina' && lista[1].dose === '5 mg + 20 mg'
      && lista[1].tomas === '1 ao pequeno-almoço, 1/2 ao jantar' && lista[1].notas === 'Vigiar edemas');
    t('só vão os medicamentos: sem o nome do utente nem outros campos', !/NOME DO UTENTE/.test(copiado) && !!lista && lista.every((m) => Object.keys(m).sort().join() === 'dci,dose,forma,nome,notas,tomas'));
    const texto = w2.document.getElementById('passarPemTexto').textContent;
    t('depois de copiar, diz os passos seguintes', !w2.document.getElementById('passarPemModal').classList.contains('hidden') && /2 medicamentos/.test(texto) && /Da Guia para a PEM/.test(texto));
    w2.close();
    t('a FAQ explica o programa, a passagem para a PEM e o histórico', /Há um programa do PEMPal para o computador\?/.test(html) && /passar a guia do PEMPal para a Medicação Habitual da PEM\?/.test(html) && /ver todas as receitas que um utente já teve\?/.test(html));
  }

  secao('27b. Nome do utente só na folha impressa');
  {
    const d = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://pempal.mgfmais.pt/pempal' });
    await new Promise((r) => setTimeout(r, 600));
    const w = d.window;
    const campo = w.document.getElementById('nomeParaImprimir');
    t('há a caixa do nome, sem preenchimento automático do navegador', !!campo && campo.getAttribute('autocomplete') === 'off' && /não fica guardado/.test(campo.placeholder));
    let noPapel = null, titulo = null;
    w.print = () => { noPapel = w.document.getElementById('printNome').textContent; titulo = w.document.title; };
    campo.value = '  Maria   Inventada ';
    w.printGuide();
    t('o nome vai para a folha impressa', noPapel === 'Maria Inventada');
    t('o nome não vai para o nome do PDF', titulo !== null && !/Maria/.test(titulo));
    t('depois de imprimir, o nome é esquecido', campo.value === '' && !/Maria/.test(w.document.getElementById('printNome').textContent));
    t('depois de imprimir, diz que o nome já se apagou', !w.document.getElementById('nomeApagadoAviso').classList.contains('hidden'));
    campo.value = 'Outro Utente';
    w.startNewGuide();
    t('guia nova: a caixa do nome fica vazia', campo.value === '');
    campo.value = '';
    w.printGuide();
    t('sem nome: fica a linha em branco para escrever à mão', noPapel === ' ');
    const usos = html.match(/getElementById\('nomeParaImprimir'\)/g) || [];
    t('o nome só é lido para imprimir e para o esquecer (nunca ao guardar)', usos.length === 2);
    w.alert = () => {};
    campo.value = 'Outro Utente';
    w.loadGuideIntoTable({ code: 'ABC123', meds: [], notes: '' });
    t('abrir outra guia: a caixa do nome fica vazia', campo.value === '');
    campo.value = 'Outro Utente';
    w.dispatchEvent(new w.Event('pagehide'));
    t('ao sair da página: a caixa do nome fica vazia', campo.value === '');
    w.close();
  }

  secao('28. Texto de fora nunca corre como código');
  {
    const abrirSeguro = (url, antes) => new Promise((res) => {
      const d = new JSDOM(html, { url, runScripts: 'dangerously', pretendToBeVisual: true,
        virtualConsole: new (require('jsdom').VirtualConsole)(),
        beforeParse(w) { w.alert = () => {}; w.confirm = () => true; w.scrollTo = () => {}; if (antes) antes(w); } });
      setTimeout(() => res(d.window), 900);
    });
    // Nenhum elemento pode ter um atributo on… que traga o nosso sinal, nem etiquetas vindas do texto.
    const limpo = (w) => ![...w.document.querySelectorAll('*')].some((e) => [...e.attributes].some((a) => /^on/i.test(a.name) && /window\.mal/i.test(a.value)))
      && !w.document.querySelector('[data-mal], img[src="x"]') && w.MAL === undefined && w.mal === undefined;
    for (const mau of ['[" autofocus onfocus="window.MAL=1]', "[' onfocus='window.MAL=1]", 'zz" onfocus="window.MAL=1', '[&quot; onfocus=&quot;window.MAL=1]',
      'ramipril 5 mg jantar (nota" data-mal="1)', '[<img src=x onerror=window.MAL=1>]']) {
      const w = await abrirSeguro('https://pempal.mgfmais.pt/pempal#juntar=' + encodeURIComponent(mau));
      w.document.querySelectorAll('#listReviewBody input').forEach((i) => i.focus());
      t('ligação #juntar= com ' + mau.slice(0, 24) + '…: não corre nada', limpo(w) && w.document.querySelectorAll('#listReviewBody input').length > 0);
      w.close();
    }
    const A = '"><img src=x onerror="window.MAL=1">';
    const med = { key: 'ramipril' + A, dci: 'Ramipril' + A, comp: ['ramipril', A, 5], nome: 'R' + A, forma: A, doseTxt: '5 mg' + A, put: A, jejum: A, peqAlmoco: A, almoco: A,
      lanche: A, jantar: A, deitar: A, sos: A, notes: A, freq: A, id: '1);window.MAL=1;(0' };
    const ma = { id: 'g-ma', code: A, nome: A, savedAt: A, notes: A, createdAt: 1, updatedAt: 1, meds: [med, null, 'x', { ...med, key: 'ramipril', comp: ['ramipril'] }, { ...med, key: 'sinvastatina', comp: ['sinvastatina'], doseTxt: '20 mg' + A }],
      clinical: { idade: A, sexo: A, tfg: A, tas: A, tad: A, k: A, na: A, dx: { [A]: A }, duracoes: { ['ramipril' + A]: A } } };
    const boa = { id: 'g-boa', createdAt: 5, updatedAt: 6, nome: 'D. Inventada & filha', code: 'ABC234', savedAt: '13/12/2026 10:00', notes: 'ver "TA"',
      clinical: { idade: 80, sexo: 'F', imc: null, tfg: 42.5, fragilidade: true, dx: { hta: true }, duracoes: { omeprazol: 12 }, atualizadoEm: '2026-12-13T10:00:00.000Z' },
      meds: [{ key: 'ramipril', dci: 'Ramipril', comp: ['ramipril'], nome: 'Ramipril', forma: 'Comprimido', doseTxt: '5 mg', put: 0.12, jejum: '', peqAlmoco: '1/2', almoco: '', lanche: '', jantar: '1', deitar: '', sos: '', notes: '' }], campoNovo: { x: 1 } };
    const verTudo = async (w, id) => {
      w.eval(`window.__g=null; GuiaStore.listar().then(l=>{window.__g=l.find(x=>x.id===${JSON.stringify(id)})})`);
      await new Promise((r) => setTimeout(r, 60));
      w.eval('openGuidesList()'); await new Promise((r) => setTimeout(r, 60));
      w.eval('loadGuideIntoTable(window.__g)');
      w.eval('openClinicalModal()');
      try { w.eval("pendingAnalysisOptions={dup:true,dose:true,inter:true,price:true,combo:true,stopp:true}; runAnalysis(true, pendingAnalysisOptions)"); } catch (e) { w.__erro = e.message; }
      w.document.querySelectorAll('#medsTableBody button').forEach((b) => { try { w.eval(b.getAttribute('onclick').replace('removeMed', 'void ').replace('editMed', 'void ')); } catch (e) {} });
    };
    {
      const w = await abrirSeguro('https://pempal.mgfmais.pt/pempal');
      await w.importGuides({ files: [{ text: async () => JSON.stringify({ formato: 'pempal-guias', versao: 1, guias: [ma, boa, null, 'x', { id: { a: 1 } }] }) }] });
      await verTudo(w, 'g-ma');
      t('guia importada: abre-se, mostra-se e analisa-se sem correr nada', limpo(w) && w.document.querySelectorAll('#medsTableBody tr').length === 3);
      t('guia importada: a análise não dá erro', !w.__erro);
      t('guia importada: o número da linha é o do PEMPal', w.eval('typeof medications[0].id') === 'number');
      const guardadas = await w.eval('GuiaStore.listar()');
      t('importa só as guias que o são', guardadas.length === 2);
      const semClin = (g) => { const r = { ...g }; delete r.clinical; return r; };
      t('uma guia boa fica igual, letra por letra, menos os dados clínicos', JSON.stringify(guardadas.find((g) => g.id === 'g-boa')) === JSON.stringify(semClin(boa)));
      t('nenhuma guia guardada leva dados clínicos', guardadas.every((g) => !('clinical' in g)));
      w.close();
    }
    {
      const w = await abrirSeguro('https://pempal.mgfmais.pt/pempal', (j) => j.localStorage.setItem('pempal.guias', JSON.stringify([ma, { id: { a: 1 }, clinical: { tfg: 30 } }])));
      await verTudo(w, 'g-ma');
      t('guia má que já estava guardada: também não corre nada', limpo(w) && w.document.querySelectorAll('#medsTableBody tr').length === 3);
      t('guia antiga com dados clínicos: regravada sem eles ao abrir o PEMPal', !/clinical/.test(w.localStorage.getItem('pempal.guias') || 'clinical'));
      t('ao abrir uma guia, os dados clínicos começam vazios', w.eval('clinicalData') === null);
      w.eval("clinicalData={idade:80, tfg:40, dx:{hta:true}}");
      t('ao guardar, os dados clínicos não vão com a guia', !('clinical' in w.eval('serializeCurrentGuide()')));
      const nuvem = w.eval(`CloudSync._lerFicheiro(${JSON.stringify({ versao: 2, guias: [ma, boa, 7], apagadas: { a: 5, b: 'x' } })})`);
      t('o que vem da nuvem é limpo da mesma maneira', nuvem.guias.length === 2 && !('clinical' in nuvem.guias[0]) && nuvem.comClinicos === true && nuvem.guias[0].meds.length === 3 && JSON.stringify(nuvem.apagadas) === '{"a":5}');
      t('a nuvem não muda uma guia boa (tira só os dados clínicos)', JSON.stringify(nuvem.guias[1]) === JSON.stringify({ ...boa, clinical: undefined }));
      t('um ficheiro da nuvem sem dados clínicos não se reescreve por isso', w.eval(`CloudSync._lerFicheiro({versao:2, guias:[], apagadas:{}}).comClinicos`) === false);
      t('aspas protegidas em escapeHtml e em atrJs', w.eval(`escapeHtml('<"&\\'>')`) === '&lt;&quot;&amp;&#39;&gt;' && !/["'<>]/.test(w.eval(`atrJs(['a"b',"c'd"])`)));
      w.close();
    }
    const codigo = html.slice(html.indexOf('function renderTable'));
    t('nenhum campo de um medicamento vai para a página sem proteção', !/>\$\{med\.[a-zA-Z]+/.test(codigo));
    t('nenhum botão leva valores por JSON.stringify sem proteção', !/onclick='[^`]*\$\{JSON\.stringify/.test(html));
  }
  secao('29. Guias, contas e computadores partilhados');
  {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    // Um navegador com a Google e a Microsoft a fingir. nuvens: { 'a@x.pt': ficheiro }; contas: quem escolhe a conta na janela de entrada.
    const navegador = async (op = {}) => {
      const s = { nuvens: {}, quem: { google: 'a@x.pt', microsoft: 'a@ms.pt' }, perguntas: [], avisos: [], scripts: [], pedidos: [], escritas: 0, copia: 1, resposta: () => true, ...op };
      const d = new JSDOM(html, { url: 'https://pempal.mgfmais.pt/pempal', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: new (require('jsdom').VirtualConsole)(),
        beforeParse(w) {
          w.alert = (m) => s.avisos.push(String(m)); w.scrollTo = () => {};
          w.confirm = (m) => { s.perguntas.push(String(m)); return s.resposta(String(m)); };
          if (s.antes) s.antes(w);
          w.google = { accounts: { oauth2: { hasGrantedAllScopes: () => true, revoke() {},
            initTokenClient: (o) => ({ requestAccessToken(p) { s.pedidos.push(p); setTimeout(() => o.callback({ access_token: 'g:' + s.quem.google, expires_in: 3600 }), 1); } }) } } };
          const cache = [];
          w.msal = { PublicClientApplication: function () {
            const resp = (c) => ({ accessToken: 'm:' + c.username, account: c, expiresOn: new Date(Date.now() + 3.6e6) });
            Object.assign(this, { initialize: async () => {}, getAllAccounts: () => cache, clearCache: ({ account }) => { cache.splice(cache.indexOf(account), 1); },
              acquireTokenSilent: async ({ account }) => resp(account),
              loginPopup: async (p) => { s.pedidos.push(p); const c = { username: s.quem.microsoft }; cache.push(c); return resp(c); } });
          } };
          const junta = w.Node.prototype.appendChild;
          w.Node.prototype.appendChild = function (n) {
            if (n.tagName === 'SCRIPT' && n.src) { s.scripts.push(n.src); setTimeout(() => n.onload && n.onload(), 1); return n; }
            return junta.call(this, n);
          };
          w.fetch = async (u, o = {}) => {
            const conta = o.headers.Authorization.slice(9), r = (x, status = 200) => ({ ok: status < 400, status, json: async () => JSON.parse(JSON.stringify(x)) });
            const grava = (t) => { s.escritas++; s.nuvens[conta] = JSON.parse(t); };
            if (s.semRede) throw new Error('sem rede');
            if (/userinfo/.test(u)) return s.semEmail ? r({}) : r({ email: conta });
            if (/graph\.microsoft/.test(u)) { if (o.method === 'PUT') { grava(o.body); return r({}); } return s.nuvens[conta] ? r(s.nuvens[conta]) : r({}, 404); }
            if (/spaces=appDataFolder/.test(u)) return r({ files: s.nuvens[conta] ? [{ id: 'f' + s.copia + '-' + conta }] : [] });
            if (/uploadType=multipart/.test(u)) { grava(o.body.split('\r\n\r\n')[2].split('\r\n--')[0]); return r({ id: 'f' + s.copia + '-' + conta }); }
            if (!u.includes('f' + s.copia + '-' + conta)) return r({}, 404);
            if (o.method === 'PATCH') { grava(o.body); return r({}); }
            return r(s.nuvens[conta]);
          };
        } });
      await espera(300);
      const w = d.window;
      Object.assign(s, { w,
        guia: (id, nome, t = 1) => w.eval(`GuiaStore.guardar({id:'${id}', code:'', nome:'${nome}', createdAt:${t}, updatedAt:${t}, meds:[]})`),
        aqui: async () => (await w.eval('GuiaStore.listar()')).map((g) => g.id).sort().join(),
        la: (c) => ((s.nuvens[c] || {}).guias || []).map((g) => g.id).sort().join(),
        sinc: async () => { w.eval('CloudSync.syncNow()'); await espera(60); },
        faz: async (f) => { await w.eval('CloudSync.' + f + '()'); await espera(30); },
        saoSuas: () => s.perguntas.filter((p) => /na sua conta: /.test(p)) });
      return s;
    };
    const g = (id, t = 1) => ({ id, code: '', nome: 'guia ' + id, createdAt: t, updatedAt: t, meds: [] });

    // --- 3. guias de um colega
    {
      const s = await navegador({ resposta: (m) => !/na sua conta: /.test(m) });
      await s.guia('A1', 'do colega'); await s.guia('A2', 'outra do colega');
      await s.faz('conectarGoogle');
      t('ao entrar, diz quantas guias não são da conta e pergunta se são suas', s.saoSuas().length === 1 && /Há 2 guias neste computador que não estão na sua conta/.test(s.saoSuas()[0]) && /«do colega»/.test(s.saoSuas()[0]));
      t('as guias do colega não vão para a minha conta', !/A1|A2/.test(JSON.stringify(s.nuvens)));
      t('e continuam no computador', await s.aqui() === 'A1,A2');
      await s.sinc(); await s.sinc();
      t('não volta a perguntar pelas mesmas', s.saoSuas().length === 1);
      s.w.eval("medications.push({id:1,key:'ramipril',dci:'Ramipril',nome:'',doseTxt:'5 mg',jantar:'1'})"); await s.w.saveGuideToList(true); await espera(80);
      t('uma guia nova, com a conta ligada, vai para a conta sem perguntar', s.nuvens['a@x.pt'].guias.length === 1 && s.saoSuas().length === 1);
      t('o e-mail não fica às claras junto das guias', /"g":/.test(s.w.localStorage.getItem('pempal.contas')) && !/a@x/i.test(s.w.localStorage.getItem('pempal.contas')));
      // abrir a do colega e guardá-la: só vai se eu disser que sim
      await s.w.eval("GuiaStore.listar().then(l=>loadGuideIntoTable(l.find(x=>x.id==='A1')))"); s.resposta = () => false; await s.w.updateGuideInList(); await espera(60);
      t('guardar a guia de um colega não a leva para a minha conta sem perguntar', /não está na sua conta\. Guardá-la também lá\?/.test(s.perguntas.at(-1)) && !/A1/.test(s.la('a@x.pt')));
      s.resposta = () => true; await s.w.updateGuideInList(); await espera(60);
      t('dizendo que sim, vai', /A1/.test(s.la('a@x.pt')) && !/A2/.test(s.la('a@x.pt')));
      s.w.close();
    }
    {
      const s = await navegador();
      await s.guia('A1', 'minha');
      await s.faz('conectarGoogle');
      t('se disser que são suas, vão para a conta', s.saoSuas().length === 1 && /Há 1 guia neste computador/.test(s.saoSuas()[0]) && s.la('a@x.pt') === 'A1');
      s.resposta = (m) => !/Apagar deste computador/.test(m);
      await s.faz('desligarGoogle');
      t('ao sair, pergunta se apaga as desta conta; «Cancelar» sai e deixa-as', /Apagar deste computador a guia da conta Google\?/.test(s.perguntas.at(-1)) && await s.aqui() === 'A1' && s.w.eval('CloudSync.ligado') === false);
      s.resposta = () => true; s.quem.google = 'b@x.pt';
      const antes = s.saoSuas().length; s.resposta = (m) => !/na sua conta: /.test(m);
      await s.faz('conectarGoogle');
      t('o colega que entra a seguir é perguntado e não fica com elas', s.saoSuas().length === antes + 1 && s.la('b@x.pt') === '' && await s.aqui() === 'A1');
      await s.guia('B1', 'do b'); s.w.eval("CloudSync.marcarMinha?.('B1')"); await s.sinc(); s.resposta = () => true;
      await s.faz('desligarGoogle');
      t('ao sair, «OK» apaga só as desta conta; as do colega e as da nuvem ficam', await s.aqui() === 'A1' && s.la('b@x.pt') === 'B1' && s.la('a@x.pt') === 'A1');
      s.quem.google = 'a@x.pt'; const n = s.saoSuas().length;
      await s.faz('conectarGoogle');
      t('quem volta a entrar não é perguntado outra vez', s.saoSuas().length === n && s.la('a@x.pt') === 'A1');
      s.semRede = true; await s.faz('desligarGoogle');
      t('sem conseguir confirmar que estão na nuvem, sair não apaga nada', await s.aqui() === 'A1' && /ficam neste computador/.test(s.avisos.at(-1)) && s.w.eval('CloudSync.ligado') === false);
      s.w.close();
    }
    { // quem já usava a nuvem, com as guias sem marca
      const s = await navegador({ nuvens: { 'a@x.pt': { versao: 2, guias: [g('V1'), g('V2', 5)], apagadas: { V3: 9 } } } });
      for (const x of [g('V1'), g('V2', 7), g('V3', 2)]) await s.guia(x.id, x.nome, x.updatedAt);
      s.w.localStorage.setItem('pempal.cloud.apagadas', '{"V3":9}');
      await s.faz('conectarGoogle');
      t('quem já usava a nuvem não é perguntado e não perde nada', s.saoSuas().length === 0 && s.la('a@x.pt') === 'V1,V2' && s.nuvens['a@x.pt'].guias.find((x) => x.id === 'V2').updatedAt === 7);
      t('uma guia apagada noutro dispositivo sai também daqui', await s.aqui() === 'V1,V2');
      const e = s.escritas; await s.sinc();
      t('só escreve na nuvem quando há mudanças', s.escritas === e);
      s.w.close();
    }
    { // a mesma guia em duas contas: apagar numa não a tira da outra
      const s = await navegador({ nuvens: { 'a@x.pt': { versao: 2, guias: [g('P')], apagadas: {} }, 'b@x.pt': { versao: 2, guias: [g('P')], apagadas: {} } } });
      s.resposta = (m) => !/Apagar deste computador/.test(m);
      await s.faz('conectarGoogle'); await s.faz('desligarGoogle'); s.quem.google = 'b@x.pt'; await s.faz('conectarGoogle');
      await s.w.deleteGuide({ id: 'P' }); await espera(60);
      t('eliminar com a conta ligada tira a guia dessa conta', s.la('b@x.pt') === '');
      await s.faz('desligarGoogle'); s.quem.google = 'a@x.pt'; await s.faz('conectarGoogle');
      t('mas não da conta do colega', s.la('a@x.pt') === 'P' && await s.aqui() === 'P');
      s.w.close();
    }
    { // duas contas da mesma pessoa ao mesmo tempo
      const s = await navegador();
      await s.faz('conectarGoogle'); await s.faz('conectarMicrosoft');
      const duas = () => s.perguntas.filter((p) => /também é sua\?/.test(p)).length;
      t('com duas contas, pergunta se são da mesma pessoa', duas() === 1);
      await s.guia('D1', 'nova'); s.w.eval("CloudSync.marcarMinha?.('D1')"); await s.sinc();
      t('com a Google e a Microsoft ligadas, a guia vai para as duas', s.la('a@x.pt') === 'D1' && s.la('a@ms.pt') === 'D1');
      s.nuvens['a@x.pt'].guias.push(g('TEL')); await s.sinc();
      t('uma guia feita no telemóvel com uma das contas chega à outra, sem perguntar', /TEL/.test(s.la('a@ms.pt')) && s.saoSuas().length === 0);
      const apagar = () => s.perguntas.filter((p) => /Apagar deste computador/.test(p)).length;
      await s.faz('desligarGoogle');
      t('sair de uma com a outra ligada não apaga nada daqui', apagar() === 0 && await s.aqui() === 'D1,TEL' && s.w.eval('CloudSync.microsoft.conectado'));
      await s.faz('conectarGoogle');
      t('não volta a perguntar se as duas são da mesma pessoa', duas() === 1 && s.saoSuas().length === 0);
      s.nuvens['a@x.pt'].apagadas.TEL = 99; s.nuvens['a@x.pt'].guias = s.nuvens['a@x.pt'].guias.filter((x) => x.id !== 'TEL'); await s.sinc();
      t('apagada no telemóvel numa das contas, sai da outra e daqui', s.la('a@ms.pt') === 'D1' && await s.aqui() === 'D1');
      await s.faz('desligarGoogle'); await s.faz('desligarMicrosoft');
      t('ao sair da última, pode apagar as guias daqui', apagar() === 1 && await s.aqui() === '' && s.la('a@ms.pt') === 'D1');
      s.w.close();
    }
    { // a segunda conta é de um colega
      const s = await navegador({ nuvens: { 'a@x.pt': { versao: 2, guias: [g('A1')], apagadas: {} }, 'a@ms.pt': { versao: 2, guias: [g('M1')], apagadas: {} } } });
      await s.faz('conectarGoogle'); s.resposta = (m) => !/também é sua\?/.test(m); await s.faz('conectarMicrosoft'); await s.sinc();
      t('se a segunda conta for de outra pessoa, não se liga e nada se mistura', !s.w.eval('CloudSync.microsoft.conectado') && s.la('a@x.pt') === 'A1' && s.la('a@ms.pt') === 'M1' && /saia primeiro da outra/.test(s.avisos.at(-1)));
      s.w.close();
    }
    { // entrar com outra conta Google sem ter saído: as guias que ela já tinha na nuvem não se perdem
      const s = await navegador({ nuvens: { 'a@x.pt': { versao: 2, guias: [g('A1')], apagadas: {} }, 'b@x.pt': { versao: 2, guias: [g('B1')], apagadas: {} } } });
      await s.faz('conectarGoogle'); s.quem.google = 'b@x.pt'; s.resposta = (m) => !/na sua conta: /.test(m);
      await s.faz('conectarGoogle');
      t('trocar de conta Google não apaga as guias que a outra tinha na nuvem', s.la('b@x.pt') === 'B1' && s.la('a@x.pt') === 'A1');
      s.w.close();
      const y = await navegador(); await y.guia('L0', 'l'); await y.faz('conectarGoogle'); y.nuvens['a@x.pt'] = { versao: 2, guias: [g('N1')], apagadas: {} }; y.copia = 2; await y.guia('L1', 'l'); y.w.eval("CloudSync.marcarMinha?.('L1')"); await y.sinc();
      t('se o ficheiro da nuvem foi refeito noutro dispositivo, junta-se e não se escreve por cima', y.la('a@x.pt') === 'L0,L1,N1');
      y.w.close();
      const x = await navegador({ semEmail: true }); await x.guia('A1', 'x'); await x.faz('conectarGoogle');
      t('sem saber que conta é, não envia nada', !x.w.eval('CloudSync.ligado') && Object.keys(x.nuvens).length === 0 && /com que conta entrou/.test(x.avisos.at(-1)));
      x.w.close();
    }
    // --- 4. eliminar sem sessão
    {
      const s = await navegador({ nuvens: { 'a@x.pt': { versao: 2, guias: [g('E1'), g('E2')], apagadas: {} } } });
      s.resposta = (m) => !/Apagar deste computador/.test(m);
      await s.faz('conectarGoogle'); await s.faz('desligarGoogle');
      await s.w.deleteGuide({ id: 'E1' }); await espera(40);
      t('eliminar sem sessão diz que a guia continua na conta e volta ao entrar', /só deste dispositivo/.test(s.perguntas.at(-1)) && /volta a aparecer aqui quando entrar/.test(s.perguntas.at(-1)) && await s.aqui() === 'E2');
      await s.faz('conectarGoogle');
      t('e é isso que acontece: fica na nuvem e volta', s.la('a@x.pt') === 'E1,E2' && await s.aqui() === 'E1,E2');
      await s.w.deleteGuide({ id: 'E1' }); await espera(60);
      t('eliminar com sessão diz «e da sua conta» e tira-a de lá', /deste dispositivo e da sua conta\?/.test(s.perguntas.at(-1)) && s.la('a@x.pt') === 'E2' && s.nuvens['a@x.pt'].apagadas.E1 > 0);
      await s.sinc();
      t('e não volta', await s.aqui() === 'E2');
      s.semRede = true; await s.w.deleteGuide({ id: 'E2' }); await espera(60); s.semRede = false; await s.sinc();
      t('eliminada com a conta ligada mas sem rede: sai da nuvem quando a rede voltar', s.la('a@x.pt') === '' && await s.aqui() === '');
      const antes = s.saoSuas().length;
      await s.w.importGuides({ files: [{ text: async () => JSON.stringify({ formato: 'pempal-guias', versao: 1, guias: [g('I1')] }) }] }); await espera(60);
      t('uma guia importada com a conta ligada vai para a conta sem perguntar', s.la('a@x.pt') === 'I1' && s.saoSuas().length === antes);
      s.w.close();
    }
    {
      const s = await navegador(); s.resposta = (m) => !/Apagar deste computador/.test(m);
      await s.faz('conectarGoogle'); s.semRede = true;
      s.w.eval("medications.push({id:1,key:'ramipril',dci:'Ramipril',nome:'',doseTxt:'5 mg',jantar:'1'})"); await s.w.saveGuideToList(true); await espera(60);
      await s.faz('desligarGoogle'); s.semRede = false;
      const so = (await s.w.eval('GuiaStore.listar()'))[0]; s.resposta = () => false; await s.w.deleteGuide(so);
      t('não diz que a guia está na conta se ela nunca lá chegou', /Não se pode desfazer/.test(s.perguntas.at(-1)) && !/Continua guardada/.test(s.perguntas.at(-1)));
      s.w.close();
    }
    // --- 5 e 9. escolher a conta; só ir à Google no menu «Entrar»
    {
      const s = await navegador({ resposta: (m) => !/Apagar deste computador/.test(m) });
      await s.w.openGuidesList(); await espera(30);
      t('abrir a Lista de Guias não vai buscar nada à Google nem à Microsoft', s.scripts.length === 0);
      const lista = s.w.document.getElementById('cloudSyncBox'), menu = s.w.document.getElementById('cloudMenu');
      const entrar = [...lista.querySelectorAll('button')].find((b) => b.textContent === 'Entrar');
      entrar.dispatchEvent(new s.w.MouseEvent('click', { bubbles: true })); await espera(30);
      t('«Entrar» na Lista de Guias abre o menu do topo e só aí carrega o que é preciso', !menu.classList.contains('hidden') && s.scripts.some((x) => /accounts\.google\.com/.test(x)) && s.pedidos.length === 0);
      [...menu.querySelectorAll('button')].find((b) => b.textContent === 'Entrar').dispatchEvent(new s.w.MouseEvent('click', { bubbles: true })); await espera(80);
      t('no menu, «Entrar» abre logo a janela da Google, a pedir para escolher a conta', s.pedidos.length === 1 && s.pedidos[0].prompt === 'select_account' && s.w.eval('CloudSync.google.conectado'));
      await s.faz('conectarGoogle');
      t('quem volta à mesma conta não tem de a escolher outra vez', s.pedidos[1].prompt === '');
      await s.faz('desligarGoogle'); await s.faz('conectarMicrosoft');
      t('na Microsoft também se escolhe a conta da primeira vez', s.pedidos.at(-1).prompt === 'select_account');
      s.w.close();
    }
    // --- 7 e 8. regras da página (CSP)
    {
      const ler = (x) => Object.fromEntries(x.split(';').map((p) => p.trim().split(/\s+/)).map(([n, ...v]) => [n, v]));
      const doSite = ler(/Content-Security-Policy: (.*)/.exec(fs.readFileSync(path.resolve(__dirname, '_headers'), 'utf8'))[1]);
      const m = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html), daPagina = m ? ler(m[1]) : {};
      t('as imagens só podem vir do próprio PEMPal', (doSite['img-src'] || []).join(' ') === "'self' data: blob:");
      const extra = 'https://pempal.pages.dev/vendor/';
      t('a página leva as mesmas regras do site, para a cópia aberta do disco', Object.keys(doSite).filter((k) => k !== 'frame-ancestors').every((k) =>
        JSON.stringify((daPagina[k] || []).filter((x) => x !== extra)) === JSON.stringify(doSite[k])) && Object.keys(daPagina).length === Object.keys(doSite).length - 1);
      t('a cópia do disco pode ir buscar a pasta vendor/ ao pempal.pages.dev', (daPagina['script-src'] || []).includes(extra) && html.includes("'https://pempal.pages.dev/vendor/'"));
      t('as regras vêm antes de qualquer código da página', !!m && m.index < html.indexOf('<script'));
    }
    // --- 6. tarefa diária e dados embutidos
    {
      const yml = fs.readFileSync(path.join(__dirname, '.github/workflows/atualizar-base.yml'), 'utf8');
      const [ler, gravar] = (yml.split(/^  gravar:\r?$/m).length === 2) ? yml.split(/^  gravar:\r?$/m) : [yml, ''];
      const usos = yml.match(/uses: .*/g);
      t('as ações estão fixas pelo código do commit', usos.length >= 4 && usos.every((u) => /@[0-9a-f]{40}\b/.test(u)));
      t('o trabalho que instala e testa não pode escrever', /^permissions: \{\}/m.test(yml) && /contents: read/.test(ler) && !/contents: write/.test(ler) && /npm ci --ignore-scripts/.test(ler) && /persist-credentials: false/.test(ler));
      t('o trabalho que grava não instala nada e confere o que recebeu', /contents: write/.test(gravar) && !/npm (ci|install|test)/.test(gravar) && /node tools\/conferir-base\.js/.test(gravar));
      const { jsonParaScript } = require('./tools/json-para-script.js');
      const mau = [['x</script><script>1</script>', '<!--', 'a\u2028b']];
      t('«<» nos dados nunca fecha o script', !/[<\u2028]/.test(jsonParaScript(mau)) && JSON.stringify(JSON.parse(jsonParaScript(mau))) === JSON.stringify(mau) && JSON.stringify(eval(jsonParaScript(mau))) === JSON.stringify(mau));
      t('os dois programas que embutem dados usam-no', ['update-infarmed.js', 'embutir-ferramentas.js'].every((f) => { const c = fs.readFileSync(path.join(__dirname, 'tools', f), 'utf8'); return /jsonParaScript\(/.test(c) && !/= \$\{JSON\.stringify|replaceConstLine\(html, '\w+', JSON\.stringify/.test(c); }));
      t('os dados que estão na página também não têm «<»', html.split('\n').filter((l) => /^\s*const (MEDS|PRETTY|COMBOS|FC_ATB|FC_PEDIATRIA|FC_ESTATINAS|FC_TABELAS|FC_REGUA|FC_TROCAS) = /.test(l)).every((l) => !l.includes('<')));
      const { conferir } = require('./tools/conferir-base.js');
      const reg = fs.readFileSync(path.join(__dirname, 'tools/registo-infarmed.txt'), 'utf8'), linha = '2026-12-14 | 1062 substâncias, 8760 apresentações | preço diferente: 6 | saíram: 1 | entraram: 0\n';
      const data = html.replace(/let MEDS_UPDATED_AT = \d+;/, 'let MEDS_UPDATED_AT = 1797200000000;');
      const falha = (f) => { try { f(); return false; } catch (e) { return true; } };
      t('conferir: aceita só dados novos', !falha(() => conferir(html, data, reg, reg + linha)));
      t('conferir: recusa código mudado, código nos dados e registo mexido', falha(() => conferir(html, data.replace('function renderTable', 'function  renderTable'), reg, reg + linha))
        && falha(() => conferir(html, data.replace('const PRETTY = {', 'const PRETTY = {"a":alert(1),'), reg, reg + linha))
        && falha(() => conferir(html, data.replace('const PRETTY = {', 'const PRETTY = {"a":"</script>",'), reg, reg + linha))
        && falha(() => conferir(html, data + '\n<script></script>', reg, reg + linha)) && falha(() => conferir(html, data, reg, 'x' + reg + linha)) && falha(() => conferir(html, data, reg, reg + 'x\n')));
    }
  }
})().catch((e) => { fail++; console.log('  ✗ secção 20, 21, 28 ou 29 deu erro: ' + e.message); }).then(() => {
  console.log(`\n${'='.repeat(46)}\n${ok} verificações passaram, ${fail} falharam\n${'='.repeat(46)}`);
  process.exit(fail ? 1 : 0);
});
