# PEMPal

Guia terapêutica em ficheiro único, para médicos e para quem toma a medicação.

## O que é

Um `pempal.html` autónomo: base de medicamentos do Infarmed, interações,
critérios STOPP/START v.3, equivalências de preço, associações em dose fixa,
leitura de caixas por fotografia (OCR) e horário imprimível com QR code.

**Sem servidor, sem contas, sem instalação.** Abre-se o ficheiro — publicado num
site, enviado por email ou guardado no disco — e está tudo disponível para quem o
abrir. Não há registo nem sessões: todas as análises estão acessíveis a toda a gente.

## Sincronização opcional na nuvem

O botão **Entrar**, ao lado do menu, liga a sincronização com o Google Drive ou o OneDrive. Continua a não haver servidor: a autenticação e a
leitura/escrita fazem-se diretamente entre o navegador e a conta do médico, num único
ficheiro (`pempal-guias.json`) numa pasta privada da conta, a que só o PEMPal acede.

- Só sobem as guias da própria conta. De que conta é cada guia fica só no navegador
  (`pempal.contas`, com um resumo da conta em vez do e-mail); não vai no ficheiro da nuvem.
  As guias que já estão na nuvem são da conta; as outras, pergunta-se uma vez. As dos
  colegas ficam no computador e não seguem.
- Duas contas ligadas ao mesmo tempo (Google e Microsoft) ficam com as mesmas guias. Por
  isso pergunta-se, uma vez, se são da mesma pessoa; se não forem, a segunda não se liga.
- Ao sair, pode apagar-se do computador as guias dessa conta: só as que se confirmou
  estarem na nuvem.
- Cada guia fica na versão mais recente; uma guia apagada não volta a aparecer vinda
  de outro dispositivo (a marca de «apagada» também vai para a nuvem).
- Eliminar sem ter entrado tira a guia só do computador: volta quando se entrar.
- A Google só é contactada ao abrir o menu «Entrar»: o programa dela carrega-se aí, para o
  navegador não bloquear a janela de entrada. Na primeira vez escolhe-se sempre a conta.
- Só se escreve na nuvem depois de a ler, para nunca apagar guias que este dispositivo
  ainda não tinha recebido.
- O acesso dura cerca de uma hora. O OneDrive renova-o sozinho; no Google, quando
  acaba, o botão volta a dizer «Entrar» e basta um clique (sem novas perguntas).
- Fica guardado só o e-mail da conta usada, nunca a palavra-passe nem o acesso.
- «Lembrar-me neste computador» (no menu «Entrar», desligado por omissão): desligado, o
  e-mail e a sessão da Microsoft ficam só nesta sessão do navegador (`sessionStorage`) e,
  ao fechá-lo, é preciso voltar a entrar; ligado, ficam no `localStorage`. Só muda com a
  sessão fechada. A sessão da própria Google (os cookies dela) não depende do PEMPal.

Um fornecedor só aparece quando o seu ID de cliente está preenchido no `pempal.html`
(logo a seguir ao comentário «CloudSync»). Sem nenhum, o botão e a caixa ficam
escondidos. Os IDs de cliente **não são segredos**: identificam a aplicação e ficam
visíveis no código de qualquer site que use estes serviços.

### Google Drive — `GOOGLE_CLIENT_ID` (grátis)

Os dois acessos pedidos (`drive.appdata`, a pasta privada da aplicação, e o e-mail)
são «não sensíveis» para a Google: não é preciso verificação da aplicação.

1. Em https://console.cloud.google.com criar um projeto (por exemplo «PEMPal»).
2. **APIs e serviços → Biblioteca**: ativar a **Google Drive API**.
3. **Google Auth Platform** (ou «Ecrã de consentimento OAuth»): tipo de utilizador
   **Externo**; nome da aplicação «PEMPal»; e-mail de apoio; domínio autorizado
   `pempal.pages.dev`; nos acessos (*Data access*) acrescentar
   `.../auth/drive.appdata` e `.../auth/userinfo.email`.
4. Em **Público** (*Audience*) carregar em **Publicar aplicação** (*Publish app*):
   em «Teste» só entram 100 contas escritas à mão e a autorização caduca a cada 7 dias.
5. **Clientes → Criar cliente**: tipo **Aplicação Web**; em **Origens JavaScript
   autorizadas** pôr `https://pempal.pages.dev` (sem barra no fim). Não é preciso URI
   de redirecionamento.
6. Copiar o **ID de cliente** (termina em `.apps.googleusercontent.com`) para
   `GOOGLE_CLIENT_ID`.

### OneDrive — `MICROSOFT_CLIENT_ID`

Desde 2024 a Microsoft só deixa registar aplicações dentro de um diretório
(*tenant*) do Microsoft Entra. Com uma conta pessoal, o diretório cria-se ao abrir uma
conta Azure gratuita, que pode pedir um cartão para confirmar a identidade.

1. Em https://entra.microsoft.com → **Registos de aplicações → Novo registo**.
2. Tipos de conta: **Contas em qualquer diretório organizacional e contas Microsoft
   pessoais** (o código usa a autoridade `common`). Nas contas institucionais a ligação
   só funciona se a instituição autorizar aplicações externas; senão o PEMPal avisa.
3. URI de redirecionamento: plataforma **Aplicação de página única (SPA)**, endereço
   `https://pempal.pages.dev/pempal` (é o endereço em que a Cloudflare serve o
   `pempal.html`).
4. **Permissões de API**: Microsoft Graph, permissões delegadas
   `Files.ReadWrite.AppFolder` e `User.Read`.
5. Copiar o **ID da aplicação (cliente)** para `MICROSOFT_CLIENT_ID`.

## Onde ficam as guias

No dispositivo de quem as grava — IndexedDB do navegador, ou `localStorage` quando o
ficheiro é aberto directamente (`file://`). Só saem dele se o médico carregar em **Entrar**:
aí vão também para a conta Google ou Microsoft dele.

Cada guia é identificada por um nome à escolha (*"IC + FA, idoso"*, *"esquema
pós-alta"*): não se pede nome nem nº de utente de ninguém.

Sem **Entrar**, `Exportar` na Lista de Guias é a única cópia de
segurança — e a forma de levar as guias para outro computador, com `Importar`.

## Segurança

As regras do navegador (CSP e outras) estão no `_headers`. A CSP está também num `<meta>`
do `pempal.html`, para a cópia que a barra do MGF+ abre do disco, que não recebe o
`_headers`. Ao mudar uma, mudar a outra: os testes conferem.

O que falta, e porquê:

- **`connect-src`** (limitar com quem a página fala). Tem de ser ensaiado com contas
  verdadeiras, pessoais e institucionais: o OneDrive entrega o ficheiro a partir de outros
  endereços, e basta faltar um para a sincronização parar. Lista para começar, primeiro em
  `Content-Security-Policy-Report-Only`: `'self' data: blob: https://www.googleapis.com
  https://oauth2.googleapis.com https://accounts.google.com https://graph.microsoft.com
  https://login.microsoftonline.com https://*.1drv.com https://*.livefilestore.com
  https://*.sharepoint.com https://*.microsoftpersonalcontent.com`. Na cópia do disco,
  juntar `https://pempal.pages.dev/vendor/`.
- **Tirar o `'unsafe-inline'`**: o código está todo dentro da página, com mais de cem
  botões com `onclick`. É uma mudança grande.

O navegador confere a impressão digital do MSAL e do `tesseract.min.js`. O resto da pasta
`vendor/` e o programa de entrada da Google (que a Google muda quando quer) não são conferidos.

O site está no Cloudflare Pages, que **não usa o `.assetsignore`** (é dos Workers): o
`README.md`, os testes e a pasta `tools/` também se abrem no site. Não têm segredos.

## Publicar no GitHub Pages

É um site estático — não há servidor, base de dados nem variáveis de ambiente.

```bash
git remote add origin https://github.com/UTILIZADOR/pempal.git
git branch -M main
git push -u origin main
```

Depois, no repositório: **Settings → Pages → Source: Deploy from a branch →
`main` / `(root)` → Save**. Ao fim de 1–2 minutos fica em
`https://UTILIZADOR.github.io/pempal/`.

O `index.html` redireciona para o `pempal.html`; o `.nojekyll` evita o
pré-processamento do Jekyll. Numa conta gratuita o repositório tem de ser público
(o código fica visível; dados de doentes não existem no servidor).

### Verificar depois de publicar

1. A página abre e a tabela de fármacos responde.
2. Adicionar dois ou três fármacos e correr **Analisar Guia**.
3. Abrir **Dados clínicos** e confirmar que os campos irrelevantes estão desactivados.
4. **Guardar** uma guia, recarregar a página (F5) e confirmar que continua na Lista de Guias.
5. **Exportar** e **Importar** o ficheiro de guias.
6. No telemóvel: a leitura de caixas por fotografia (exige HTTPS, que o Pages dá).
7. A instalação como aplicação (PWA) — o manifesto é gerado como blob; se o browser
   não oferecer "Instalar", é o ponto a rever primeiro.

Também funciona aberto directamente do disco (`file://`) ou enviado por email:
nesse caso as guias ficam em `localStorage` em vez de IndexedDB.

## Atualizar a base do Infarmed

Os dados estão embebidos no `pempal.html` e vêm do `allPackages.xls`, o ficheiro
que o botão de exportação da Pesquisa do Medicamento do Infarmed descarrega.

```
npm install
npm run atualizar-base                                  # descarrega e atualiza
node tools/update-infarmed.js --dry-run                 # só compara, não escreve
node tools/update-infarmed.js --file allPackages.xls    # usa um ficheiro já descarregado
```

O programa compara a base nova com a que está no `pempal.html`. Se forem iguais,
não mexe em nada. Se a nova for muito mais pequena do que a atual, ou se faltarem
as colunas dos preços, pára sem escrever. Cada alteração fica numa linha de
`tools/registo-infarmed.txt`.

No GitHub, `.github/workflows/atualizar-base.yml` faz isto sozinho todos os dias:
descarrega, compara, corre os testes e só então grava o `pempal.html` novo, que a
Cloudflare publica. São dois trabalhos: o primeiro instala pacotes e só pode ler; o segundo
grava, depois de `tools/conferir-base.js` ver que só mudaram os dados, que têm o formato certo e que
ficaram pelo menos 90% das substâncias e das apresentações que já lá estavam e que nenhuma dosagem foi trocada por
outra. Se falhar, nada é publicado e o GitHub avisa por e-mail.

### Aceitar uma dosagem trocada

Se num medicamento sair uma dosagem e entrar outra, com o mesmo nome, forma e embalagem, a tarefa do GitHub pára e
diz quais são. Enquanto não se resolver, a base publicada fica como está. Confirmar no Infarmed e, se estiver certo,
atualizar à mão, com o `pempal.html` sem outras mudanças por publicar:

```
git pull --rebase
npm run atualizar-base          # mostra outra vez as dosagens trocadas
npm test
git commit -m "Base do Infarmed: dosagem trocada confirmada" pempal.html tools/registo-infarmed.txt
git push
```

Vale só para as trocas dessa atualização: a seguinte volta a parar. Se a lista mostrar uma troca que não confirmou,
não publicar: `git restore pempal.html tools/registo-infarmed.txt`.

## Interações medicamentosas

Os dados estão embebidos no `pempal.html` e vêm de `dados-fonte/Interações/InteraçõesNovo.xlsx`
(a pasta `dados-fonte` não vai para o GitHub), que tem duas folhas:

| Folha | O que traz | Origem |
|-------|------------|--------|
| `Interações`  | a descrição de cada interação (191 541 linhas) | DrugBank 5.1, via Kaggle e Mendeley Data |
| `Interações2` | a gravidade: Major, Moderada ou Minor (175 201 linhas) | DDInter |

As descrições reduzem-se a 86 frases-tipo, traduzidas em `INTER_TMPL`.

A gravidade vem do DDInter, um ficheiro por grupo ATC (`dados-fonte/Interações/ddinter_downloads_code_<letra>.csv`).
A página de download do DDInter só mostra oito (A, B, D, H, L, P, R e V); os outros seis
(C, G, J, M, N e S) estão no mesmo endereço e foram descarregados a 2026-12-05. Com os 14,
7493 pares que estavam «Não classificada» passaram a ter gravidade (1730 graves, entre eles
digoxina + amiodarona, sertralina + tramadol e lisinopril + espironolactona). Continuam sem
gravidade 46% dos pares: os que o DDInter não tem ou classifica como «Unknown». A gravidade
nunca é deduzida do texto da descrição.

**Correções feitas à origem (dezembro de 2026):**

- **Sentido das frases.** Em 24 das 86 frases-tipo a origem traz os dois fármacos pela
  ordem contrária («Warfarin may increase the anticoagulant activities of
  Acetylsalicylic acid»). Nessas, a frase portuguesa foi invertida. As restantes já
  estavam certas ou descrevem um efeito somado, em que a ordem não muda o sentido.
- **Fármacos que não estavam ligados** (os nomes não coincidiam): lítio (descrições),
  cloreto de potássio, sulfato ferroso, hidróxido de alumínio, butilescopolamina,
  lisdexanfetamina, canabidiol e THC, somatropina, folinato de cálcio, retinol,
  alfatocoferol, iodeto de potássio, picossulfato de sódio, ómega-3, toxina botulínica A
  e as insulinas aspártico e pré-misturadas.
- **Sais, ésteres e isómeros** herdam as interações da substância-mãe: valproato
  semissódico, metildigoxina, dexibuprofeno, valerato de estradiol e acetilsalicilato
  de lisina.
- **Mesmo comprimido.** A análise deixou de assinalar interações entre os componentes
  de uma associação em dose fixa.

Para ligar mais fármacos, acrescenta-se o nome a `novas` e a `nomes` em
`tools/interacoes-nomes.json` e corre-se o programa abaixo. O mesmo programa dá a
gravidade do DDInter a todos os pares que ainda estejam «Não classificada»:

```
node tools/ligar-interacoes.js --dry-run    # mostra o que mudaria
node tools/ligar-interacoes.js              # acrescenta e grava
```

O programa só acrescenta: nunca altera uma descrição ou uma gravidade que já exista.

Sem dados em nenhuma das fontes: zofenopril, imidapril, finerenona, vericiguat,
tirzepatida, metamizol, bilastina e ebastina.

## Equivalências de dose (IECA, ARA e estatinas)

A tabela está em `EQUIV_DOSE`, dentro do `pempal.html`, e veio de
`dados-fonte/Equivalencias.xlsx` (célula verde = doses equipotentes). O critério é a
potência: efeito anti-hipertensor nos IECA e nos ARA, redução percentual do C-LDL nas
estatinas.

A tabela é feita de **degraus**: cada
dose pertence a um só degrau e equivale a todas as outras do mesmo degrau. Assim, duas
trocas seguidas nunca mudam a dose de partida. O Excel foi acertado e coincide com o site.

**IECA** (mg/dia)

| Degrau | Doses equivalentes |
|--------|--------------------|
| 1 | enalapril 5 · lisinopril 5 · ramipril 1,25 · perindopril 2 / 2,5 · trandolapril 0,5 |
| 2 | enalapril 10 · lisinopril 10 · ramipril 2,5 · perindopril 4 / 5 |
| 3 | enalapril 20 · lisinopril 20 · ramipril 5 · perindopril 8 / 10 · trandolapril 2 · fosinopril 20 |
| 4 | ramipril 10 · trandolapril 4 |

**ARA** (mg/dia)

| Degrau | Doses equivalentes |
|--------|--------------------|
| 0 | candesartan 4 · valsartan 40 · irbesartan 75 · olmesartan 10 · telmisartan 20 |
| 1 | losartan 50 · candesartan 8 · valsartan 80 · irbesartan 150 · eprosartan 600 · olmesartan 20 · telmisartan 40 · azilsartan 20 |
| 2 | losartan 100 · candesartan 16 · valsartan 160 · irbesartan 300 · olmesartan 40 · telmisartan 80 · azilsartan 40 |
| 3 | candesartan 32 · valsartan 320 · azilsartan 80 |

**Estatinas** (mg/dia; nas associações, a dose é a da estatina e a ezetimiba é 10 mg)

| Redução do C-LDL | Doses equivalentes |
|------------------|--------------------|
| ≈ 20% | pravastatina 10 (sem equivalente) |
| 24–30% | pravastatina 20 · sinvastatina 10 · fluvastatina 40 · lovastatina 20 |
| 31–35% | pravastatina 40 · sinvastatina 20 · fluvastatina 80 · pitavastatina 1 |
| 36–40% | atorvastatina 10 · sinvastatina 40 · pitavastatina 2 · rosuvastatina 5 |
| 41–46% | atorvastatina 20 · rosuvastatina 10 · pitavastatina 4 · sinvastatina + ezetimiba 10 |
| 48–49% | atorvastatina 40 · rosuvastatina 20 · sinvastatina + ezetimiba 20 |
| 52–55% | atorvastatina 80 · rosuvastatina 40 · sinvastatina + ezetimiba 40 · atorvastatina + ezetimiba 10 · rosuvastatina + ezetimiba 5 · pitavastatina + ezetimiba 2 |
| 57–60% | atorvastatina + ezetimiba 20 · rosuvastatina + ezetimiba 10 · pitavastatina + ezetimiba 4 |
| 60–61% | atorvastatina + ezetimiba 40 · rosuvastatina + ezetimiba 20 |
| 64–66% | atorvastatina + ezetimiba 80 · rosuvastatina + ezetimiba 40 |

A rosuvastatina 40 está na tabela, mas nunca se propõe como troca.

**Fontes da revisão:** DDD da OMS, tabelas de doses equivalentes da ABDA (Alemanha), tabelas
de substituição da Alberta Health Services, bpac NZ, RCM da pitavastatina (ensaios diretos
com atorvastatina e sinvastatina) e valores de redução do C-LDL do NICE.

**Pontos em que as fontes divergem** (a tabela segue a primeira opção):

- Azilsartan: está um degrau acima do que dão as tabelas da OMS e da ABDA, porque num
  ensaio azilsartan 40 igualou olmesartan 40. A posição do azilsartan 20 é extrapolada.
- Olmesartan e telmisartan: seguem a OMS e a ABDA (olmesartan 20 = losartan 50). A
  tabela de Alberta põe-nos um degrau acima.
- Perindopril 8/10: fica com ramipril 5 (proporcional). Também se defende ramipril 10,
  dose máxima com dose máxima.
- Trandolapril e fosinopril: seguem a escala de Alberta; a OMS poria o trandolapril um
  degrau abaixo.
- Atorvastatina 10: fica com sinvastatina 40 (valores do NICE); a escala da FDA dá
  sinvastatina 20. Rosuvastatina 20 fica com atorvastatina 40; nos ensaios VOYAGER e
  STELLAR aproxima-se de atorvastatina 80.
- Associações com ezetimiba: há poucos ensaios por dose, sobretudo com rosuvastatina e
  pitavastatina.

O original do Excel, anterior à revisão, está guardado fora desta pasta, em
`_arquivo/PEMPal_antes_correcoes_2026-12-05/Equivalencias_original.xlsx`.

## Testes

```
npm install     # jsdom (testes) e xlsx (ler o ficheiro do Infarmed)
npm test
```

## Fontes e licenças

**Critérios STOPP/START v.3** — O'Mahony D, Cherubini A, Renom Guiteras A, et al.
*STOPP/START criteria for potentially inappropriate prescribing in older people: version 3.*
Eur Geriatr Med. 2023;14(4):625–632. [doi:10.1007/s41999-023-00777-y](https://doi.org/10.1007/s41999-023-00777-y)
Licenciado sob [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/).
**Alterações face ao original** (indicação exigida pela licença): traduzidos para português e
convertidos em regras de avaliação automática, ligadas às DCI e apresentações comercializadas em
Portugal. Alguns critérios foram simplificados, para se poderem avaliar com os dados que o programa
recolhe. Para a redação completa, veja o artigo original.

**Cobertura:** 188 dos 190 critérios da versão 3: os 133 STOPP e 55 dos 57 START. Faltam o START H5
(vitamina D com défice confirmado) e o START K1 (opioide potente na dor moderada a grave). Três (STOPP A1, A2 e START A1)
dependem da indicação de cada prescrição e surgem como pergunta de revisão, não como alerta
automático. Cada critério só é avaliado se os dados clínicos de que depende estiverem preenchidos —
a ausência de alerta não significa conformidade.

**Medicamentos e preços** — dados públicos do INFARMED, I.P. O INFARMED não subscreve o PEMPal.

**Interações, descrições** — dados derivados do DrugBank 5.1 (Wishart DS, et al.
*Nucleic Acids Res.* 2018;46(D1):D1074–D1082), obtidos dos conjuntos públicos
[Drug-Drug Interactions](https://www.kaggle.com/datasets/mghobashy/drug-drug-interactions)
(Kaggle, mghobashy, licença Apache 2.0, derivado dos dados do Therapeutics Data Commons)
e *Data of multiple-type drug-drug interactions* (Hui Yu, Mendeley Data,
2020, [doi:10.17632/md5czfsfnd.1](https://doi.org/10.17632/md5czfsfnd.1), CC BY 4.0).
Os dados do DrugBank são de uso não comercial.

**Interações, gravidade** — [DDInter](https://ddinter.scbdd.com/) (Xiong G, et al.
*Nucleic Acids Res.* 2022;50(D1):D1200–D1207), sob licença
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): uso não comercial e
partilha nos mesmos termos. Por isso os dados de interações dentro do `pempal.html`
(`INTER_SUBST`, `INTER_TMPL`, `INTER_PAIRS`) ficam também sob CC BY-NC-SA 4.0.
**Alterações face às fontes:** nomes ligados às DCI portuguesas, frases traduzidas, ordem
dos fármacos corrigida em 24 frases-tipo e herança de interações por sais e ésteres.
Nenhuma destas fontes subscreve o PEMPal.

**Rotação de opioides** — tabela própria (`tools/ferramentas/opioides.json`), com a fonte em cada linha.
Contém informação do setor público com a [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
© NHS Specialist Pharmacy Service, nos textos do NHS SPS.
Nenhuma das entidades citadas reviu ou aprova esta tabela.

**Troca de antidepressivos** — escrito por nós a partir das fontes indicadas em cada resultado
(`tools/ferramentas/antidepressivos.json`): Taylor DM, Barnes TRE, Young AH.
*The Maudsley Prescribing Guidelines in Psychiatry.* 14.ª ed. Wiley-Blackwell; 2021. Tabela 3.7, pp. 338-341
([página do livro](https://www.maudsley-prescribing-guidelines.co.uk/)); © NHS Specialist Pharmacy Service, nos textos
do NHS SPS; RCM e folhetos. Os autores e a editora do livro e o NHS SPS não reviram nem aprovam esta página.
As regras da troca de antidepressivos não estão sob nenhuma licença Creative Commons. Os direitos sobre as obras citadas são dos seus titulares.

A atribuição completa está na página **Sobre** da aplicação e no painel STOPP/START dos
resultados da análise.

## Aviso

Ferramenta de apoio; não substitui julgamento clínico nem consulta médica. A ausência de
alerta não significa ausência de problema.

## Contacto

pempal@proton.me — sem dados de doentes, por favor.

© 2026 Rui Malha. O código do PEMPal é obra própria; as fontes de dados mantêm as suas
licenças, indicadas acima.
