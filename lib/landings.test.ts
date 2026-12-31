import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { slugify, hrefForSlug, isLandingDir, slugParaLanding, LANDINGS_HTML } from './landings.ts';
import { developmentsFallback } from './developments.ts';
import { SITE } from './site.ts';

/* ---------- slugify ---------- */
// acentos viram ASCII (é o que faz "Maxx Santa Ângela" bater com app/maxx-santa-angela)
assert.equal(slugify('Maxx Santa Ângela'), 'maxx-santa-angela');
assert.equal(slugify('Gran Ville Santo Ângelo'), 'gran-ville-santo-angelo');
assert.equal(slugify('Maitá'), 'maita');
assert.equal(slugify('Avelã'), 'avela');
// pontuação e espaços repetidos colapsam num hífen só, sem sobrar nas pontas
assert.equal(slugify('  Doppio — Jundiaí!  '), 'doppio-jundiai');

/* ---------- hrefForSlug ---------- */
// Regressão que motivou o teste: estas 8 landings foram migradas depois da lista
// escrita à mão e ficaram de fora dela, então seus cards em /lotus-lancamentos
// caíam no WhatsApp em vez de abrir a página.
for (const slug of [
  'allegrato', 'avalon', 'best-view-residence', 'doppio-jundiai',
  'maita', 'odeon', 'portal-dos-lagos', 'sky-videiras',
]) {
  assert.equal(hrefForSlug(slug), `/${slug}`, `landing ${slug} deveria linkar`);
}

// Rotas do portal não são landings de empreendimento — um lançamento chamado
// "Lotus Busca" não pode sequestrar a página de busca. A Área do Corretor, além
// disso, é logada: como landing, entraria no sitemap.
// lotus-imovel, -condominio, -lancamentos e -corretores também: são o source dos
// formulários dessas páginas (leadDoPortal), e como landing o lead delas ganharia
// a marca de lançamento na rota /api/lead.
for (const slug of [
  'lotus-busca', 'lotus-home', 'meus-dados', 'api', 'area-do-corretor',
  'lotus-imovel', 'lotus-condominio', 'lotus-lancamentos', 'lotus-corretores',
  'por-que-meu-imovel-nao-vende', 'tour-jundiai',
]) {
  assert.equal(hrefForSlug(slug), null, `${slug} não é landing`);
}

// Slug sem página: card cai no contato, não gera link quebrado.
// O exemplo era 'lago-samambaia' até a landing dela existir. Nome inventado
// agora, para o teste não voltar a quebrar quando um empreendimento novo entrar.
assert.equal(hrefForSlug('empreendimento-que-nao-existe'), null);

/* ---------- slugParaLanding (coluna landing_slug, migration 0004) ---------- */
// O motivo da coluna existir: nome comercial livre, link continua certo.
assert.equal(slugParaLanding('vivarte', 'Vivarte Grand Alamedas'), 'vivarte');
assert.equal(hrefForSlug(slugParaLanding('vivarte', 'Vivarte Grand Alamedas')), '/vivarte');
// Sem vínculo explícito, mantém o comportamento antigo (deriva do nome).
assert.equal(slugParaLanding(null, 'Maxx Santa Ângela'), 'maxx-santa-angela');
assert.equal(slugParaLanding(undefined, 'Allegrato'), 'allegrato');
// Coluna presente mas vazia/em branco não conta como vínculo — cai no nome.
assert.equal(slugParaLanding('', 'Allegrato'), 'allegrato');
assert.equal(slugParaLanding('   ', 'Allegrato'), 'allegrato');
// O explícito também é normalizado: quem digita no dash não precisa acertar a forma.
assert.equal(slugParaLanding(' Vivarte ', 'qualquer coisa'), 'vivarte');
assert.equal(slugParaLanding('Best View Residence', 'x'), 'best-view-residence');
// Slug explícito para página que não existe: sem link, e sem link quebrado.
assert.equal(hrefForSlug(slugParaLanding('pagina-inexistente', 'x')), null);

// A trava de verdade: toda landing em app/ tem que linkar. Criar uma pasta nova
// sem mais nada já é suficiente, e este teste falha se algum filtro a excluir.
const appDir = join(process.cwd(), 'app');
const landings = readdirSync(appDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && isLandingDir(appDir, e.name))
  .map((e) => e.name);

assert.ok(landings.length >= 23, `esperava ao menos 23 landings em app/, achei ${landings.length}`);
for (const slug of landings) {
  assert.equal(hrefForSlug(slug), `/${slug}`, `landing ${slug} existe em app/ mas não linka`);
}

/* ---------- toda landing aparece na vitrine ---------- */
// A vitrine (home e /lotus-lancamentos) mostra os lançamentos do Supabase MAIS as
// landings que nenhum deles representa, e os dados dessas últimas saem de
// developmentsFallback. Uma landing sem entrada lá só apareceria se alguém a
// cadastrasse no dash — que é exatamente como 8 páginas prontas ficaram
// invisíveis antes. Criar app/<slug>/page.tsx sem a entrada quebra aqui.
const fallbackSlugs = developmentsFallback
  .map((d) => d.href?.replace(/^\//, '') ?? '')
  .filter(Boolean);

for (const slug of landings) {
  assert.ok(
    fallbackSlugs.includes(slug),
    `landing ${slug} não tem entrada em lib/developments.ts — não apareceria na vitrine sem cadastro no dash`,
  );
}

/* ---------- landings estáticas ---------- */
// As de LANDINGS_HTML não moram em app/: são public/<slug>/index.html servidos
// por um rewrite. O slug listado sem o arquivo no lugar vira 404 no link do
// card, que é a única forma de quebrar delas.
for (const slug of LANDINGS_HTML) {
  assert.ok(
    existsSync(join(process.cwd(), 'public', slug, 'index.html')),
    `landing estática ${slug} está em LANDINGS_HTML mas não tem public/${slug}/index.html`,
  );
  assert.equal(hrefForSlug(slug), `/${slug}`, `landing estática ${slug} deveria linkar`);
}

/* ---------- a landing estática não pode ir ao ar em branco ---------- */
// Como o Lago Samambaia foi: o template esconde cada bloco com
// `.reveal{opacity:0}` e conta com um script que devolve a classe `in` quando o
// bloco entra na tela — script que o export "arquivo único" não traz. O texto
// fica no DOM, invisível, e a página abre vazia.
//
// Escapou da revisão porque o próprio template mostra tudo dentro de um
// `@media (prefers-reduced-motion:reduce)`: quem revisa com animações reduzidas
// vê a página inteira. Só o navegador comum vê o branco.
//
// A correção mora no fim do arquivo, no bloco `data-lt-revelar`. Uma landing
// nova que chegue escondendo `.reveal` sem trazer nem o script próprio nem o
// bloco falha aqui, antes de ir ao ar.
const ESTADOS_DE_SCRIPT = [
  { regra: '.header.scrolled', classe: 'scrolled', sintoma: 'o cabeçalho fixo fica transparente por cima do texto' },
  { regra: '.wa-float.show', classe: 'show', sintoma: 'o botão do WhatsApp nunca sobe' },
];

const escondeReveal = /\.reveal\s*\{[^}]*opacity\s*:\s*0/;

for (const slug of LANDINGS_HTML) {
  const html = readFileSync(join(process.cwd(), 'public', slug, 'index.html'), 'utf8');

  if (escondeReveal.test(html)) {
    assert.ok(
      html.includes('data-lt-revelar') || html.includes('IntersectionObserver'),
      `landing ${slug} esconde .reveal e não traz como mostrar de volta — abriria em branco`,
    );
  }

  // Mesma causa da página em branco, outro sintoma. O template também conta com
  // o script para dar fundo ao cabeçalho fixo depois da rolagem e para fazer o
  // botão do WhatsApp subir. Sem isso o cabeçalho atravessa o texto transparente
  // e o botão nunca aparece — foi assim que as duas landings da Applausi ficaram
  // desconfiguradas. O CSS declara o estado; alguém precisa aplicá-lo.
  //
  // A busca é pelo nome da classe entre aspas: o CSS a escreve como seletor
  // (`.header.scrolled{`) e só um script a escreve como string.
  for (const { regra, classe, sintoma } of ESTADOS_DE_SCRIPT) {
    if (!html.includes(regra)) continue;
    assert.ok(
      html.includes(`'${classe}'`) || html.includes(`"${classe}"`),
      `landing ${slug}: o CSS usa ${regra}, mas nenhum script aplica "${classe}" — ${sintoma}`,
    );
  }

  // O rodapé institucional é quem identifica a imobiliária responsável pela
  // página (CRECI e CNPJ inclusive) e quem devolve o visitante ao portal.
  assert.ok(
    html.includes('data-rodape-lotus'),
    `landing ${slug} está sem o rodapé da Lotus`,
  );

  // Os dados estruturados descrevem o empreendimento para o Google e o Bing.
  // Bloco que não é JSON válido é ignorado sem aviso nenhum. Gioviale, Oásis,
  // Reserva Castanheira e Santorini estavam sem (diagnóstico de 16/11/2026).
  const blocosJsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocosJsonLd.length > 0, `landing ${slug} está sem JSON-LD`);
  for (const [, json] of blocosJsonLd) {
    let dado: Record<string, unknown> = {};
    assert.doesNotThrow(() => (dado = JSON.parse(json)), `landing ${slug}: JSON-LD que não é JSON válido`);
    assert.equal(dado['@context'], 'https://schema.org', `landing ${slug}: JSON-LD sem o @context do schema.org`);
    assert.ok(dado['@type'], `landing ${slug}: JSON-LD sem @type`);
  }
}

// E o contrário: entrada apontando para página que não existe vira card com link
// quebrado na home, já que o fallback não passa por hrefForSlug. Vale tanto a
// pasta em app/ quanto o HTML estático — as duas são página de verdade.
const paginas = new Set([...landings, ...LANDINGS_HTML]);
for (const slug of fallbackSlugs) {
  assert.ok(
    paginas.has(slug),
    `lib/developments.ts aponta para /${slug}, que não existe nem em app/ nem em LANDINGS_HTML`,
  );
}

/* ---------- a foto do card existe ---------- */
// Caminho errado não quebra a página: o card sai sem foto, em silêncio. Foi
// quase o que aconteceu com o Reserva dos Lagos em 22/12/2026, quando o terminal
// trocou "/reserva-dos-lagos/…" por "C:/Program Files/…". As fotos que moram
// fora do site (https://) ficam de fora desta conferência.
for (const { name, img } of developmentsFallback) {
  if (!img || img.startsWith('https://')) continue;
  assert.ok(
    img.startsWith('/') && existsSync(join(process.cwd(), 'public', decodeURI(img))),
    `${name} aponta a foto do card para ${img}, que não existe em public/`,
  );
}

/* ---------- o WhatsApp das páginas é o da Lotus ---------- */
// O Mistral e o Epic ficaram no ar com o número de exemplo do modelo
// (5511900000000): a página parecia certa, e todo botão e formulário abria uma
// conversa com ninguém. Corrigido em 22/12/2026. Nas estáticas o número pode
// estar no HTML ou num script de midia/, por isso a busca é nos dois.
const WHATSAPP_DA_LOTUS = SITE.telefone.replace(/\D/g, '');

/** O HTML e os scripts de uma landing estática. */
function arquivosDaEstatica(slug: string): string[] {
  const pasta = join('public', slug);
  const scripts = [pasta, join(pasta, 'midia')]
    .filter((lugar) => existsSync(lugar))
    .flatMap((lugar) => readdirSync(lugar).filter((nome) => nome.endsWith('.js')).map((nome) => join(lugar, nome)));
  return [join(pasta, 'index.html'), ...scripts];
}

const arquivosComTelefone = [
  ...LANDINGS_HTML.flatMap(arquivosDaEstatica),
  ...readdirSync('components').filter((nome) => nome.endsWith('.tsx')).map((nome) => join('components', nome)),
];

for (const arquivo of arquivosComTelefone) {
  for (const [numero] of readFileSync(arquivo, 'utf8').matchAll(/\b55\d{10,11}\b/g)) {
    assert.equal(numero, WHATSAPP_DA_LOTUS, `${arquivo} usa o WhatsApp ${numero}, que não é o da Lotus`);
  }
}

/* ---------- formulário de landing estática grava o contato no CRM ---------- */
// Auten Serrah, Edifício Trend e Reserva di Medeiros ficaram de 23/09 a
// 22/12/2026 dizendo "Recebemos seus dados" sem mandar nada, e outras 11 só
// abriam o WhatsApp: quem não mandava a mensagem se perdia. Todo formulário
// grava o contato, pelo script da própria página ou pelo registrar-contato.js,
// e com a origem da página, que é o que liga o contato ao lançamento no CRM.
for (const slug of LANDINGS_HTML) {
  const codigo = arquivosDaEstatica(slug).map((arquivo) => readFileSync(arquivo, 'utf8')).join('\n');
  const formularios = codigo.match(/<form\b[\s\S]*?<\/form>/g) ?? [];
  if (formularios.length === 0) continue;

  const pelaPagina = /['"]\/api\/lead['"]/.test(codigo);
  const peloCompartilhado = /<script src="\/registrar-contato\.js" data-source="[^"]+" data-interest="[^"]+" defer>/.test(codigo);
  assert.ok(pelaPagina || peloCompartilhado, `/${slug} tem um formulário que não grava o contato no CRM`);
  assert.ok(!(pelaPagina && peloCompartilhado), `/${slug} grava cada contato duas vezes`);

  const origens = [...codigo.matchAll(/['"]landing_([a-z0-9-]+)['"]/g)].map(([, origem]) => origem);
  assert.deepEqual([...new Set(origens)], [slug], `/${slug} grava o contato com a origem errada`);

  // O registrar-contato.js acha os campos pelo `name`: só com id, o contato
  // chegaria sem nome e sem telefone, e a rota recusa.
  if (peloCompartilhado) {
    for (const formulario of formularios) {
      for (const campo of [/name="consentimento"/, /name="nome"/, /name="tel(efone)?"/]) {
        assert.match(formulario, campo, `/${slug} tem um formulário sem o campo ${campo.source}`);
      }
    }
  }
}

/* ---------- a janela de ampliar abre o arquivo original ---------- */
// Os pacotes HTML chegam com `img.currentSrc || img.src` na janela de ampliar.
// Com as versões menores no srcset (31/12/2026), o currentSrc do celular é a foto
// de 640 px, e as cotas da planta não se leem. O src é sempre o original.
for (const slug of LANDINGS_HTML) {
  if (!/\ssrcset="/.test(readFileSync(join('public', slug, 'index.html'), 'utf8'))) continue;
  for (const arquivo of arquivosDaEstatica(slug)) {
    assert.doesNotMatch(readFileSync(arquivo, 'utf8'), /currentSrc/, `${arquivo} abre a versão do celular na janela de ampliar: use img.src`);
  }
}

console.log(
  `ok — ${landings.length} landings em app/ + ${LANDINGS_HTML.length} estáticas, todas linkáveis`,
);

/* ---------- nomes que não geram o slug da landing ---------- */
// Sem esta correção o registro do banco é descartado por não ter landing, a
// entrada curada ocupa o lugar dele com a construtora genérica, e o
// empreendimento some da página da construtora de verdade.
assert.equal(slugParaLanding(null, 'Vivarte Grand Alamedas'), 'vivarte');
assert.equal(slugParaLanding(null, 'Authoria By Tebas'), 'authoria');
assert.equal(slugParaLanding(null, 'Villagio Engordadouro'), 'villaggio-engordadouro');
assert.equal(slugParaLanding(null, 'Terria'), 'terria-by-rodrigo-faro');
// A trava que faltava: o mapa só cumpre a função se o destino existir de fato.
// Um alvo com erro de digitação deixa o empreendimento fora da vitrine do mesmo
// jeito que a falta do mapa — e em silêncio, que é o pior dos dois.
for (const nome of ['Vivarte Grand Alamedas', 'Authoria By Tebas', 'Villagio Engordadouro', 'Terria']) {
  const slug = slugParaLanding(null, nome);
  assert.ok(hrefForSlug(slug), `"${nome}" aponta para /${slug}, que não é uma landing existente`);
}
// O landing_slug explícito continua tendo precedência sobre o mapa.
assert.equal(slugParaLanding('outra-landing', 'Vivarte Grand Alamedas'), 'outra-landing');
// Nome sem correção segue derivando normalmente.
assert.equal(slugParaLanding(null, 'Allegrato'), 'allegrato');
