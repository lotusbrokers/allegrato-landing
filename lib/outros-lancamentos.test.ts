// "Outros lançamentos" (lib/outros-lancamentos.ts): a escolha em roda, o HTML
// do bloco e o encaixe dele nas 38 landings (React e HTML estático).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  QUANTOS_NO_BLOCO,
  comBlocoAntesDoRodape,
  htmlOutrosLancamentos,
  outrosLancamentos,
  precoParaOrdenar,
  type LancamentoDaVitrine,
} from './outros-lancamentos.ts';
import { LANDINGS_HTML, isLandingDir } from './landings.ts';

const l = (slug: string, neighborhood: string, city: string, priceNum = 0, price: string | null = null): LancamentoDaVitrine => ({
  name: slug.replace(/-/g, ' '),
  neighborhood,
  city,
  priceNum,
  price,
  img: `/${slug}/capa.jpg`,
  href: `/${slug}`,
});

// Parecida com a vitrine de 15/12/2026: bairro cheio (Medeiros), grafias do
// mesmo guia (Bonfiglioli), lançamentos sem preço e cidades com um só.
const VITRINE: LancamentoDaVitrine[] = [
  l('allegrato', 'Medeiros', 'Jundiaí', 358182),
  l('gioviale', 'Medeiros', 'Jundiaí', 360153),
  l('brisas-do-japi', 'Medeiros', 'Jundiaí', 370000),
  l('reserva-di-medeiros', 'Medeiros', 'Jundiaí', 389990),
  l('reserva-castanheira', 'Medeiros', 'Jundiaí', 461734),
  l('vigore', 'Colônia', 'Jundiaí', 397896),
  l('vistta-castanho', 'Castanho', 'Jundiaí', 281295),
  l('vivarte', 'Jardim Carolina', 'Jundiaí', 0, 'a partir de R$ 498.820'),
  l('santorini', 'Bonfiglioli', 'Jundiaí', 1019707),
  l('terria-by-rodrigo-faro', 'Jardim Bonfiglioli', 'Jundiaí'),
  l('doppio-jundiai', 'Campos Elíseos', 'Jundiaí', 2085061),
  l('epic-jundiai', 'Jardim Botânico', 'Jundiaí'),
  l('mistral-jundiai', 'Jardim Botânico', 'Jundiaí'),
  l('avela', 'Jardim Primavera', 'Itupeva', 597004),
  l('vila-triunfo', 'Jardim Primavera', 'Itupeva'),
  l('gran-ville-santo-angelo', 'Guacuri', 'Itupeva', 362934),
  l('best-view-residence', 'Cambuí', 'Campinas', 693641),
  l('forest-houses', 'Leitão', 'Louveira'),
];
const slug = (x: LancamentoDaVitrine) => (x.href ?? '').slice(1);

test(`cada página mostra ${QUANTOS_NO_BLOCO} outros, sem ela mesma e sem repetir`, () => {
  for (const atual of VITRINE) {
    const escolhidos = outrosLancamentos(slug(atual), VITRINE).map(slug);
    assert.equal(escolhidos.length, QUANTOS_NO_BLOCO, slug(atual));
    assert.ok(!escolhidos.includes(slug(atual)), `${slug(atual)} aparece no próprio bloco`);
    assert.equal(new Set(escolhidos).size, escolhidos.length, `${slug(atual)} repete lançamento`);
  }
});

test('todo lançamento recebe link de 3 a 7 páginas: a roda não deixa ninguém de fora', () => {
  const recebidos = new Map(VITRINE.map((x) => [slug(x), 0]));
  for (const atual of VITRINE) for (const x of outrosLancamentos(slug(atual), VITRINE)) recebidos.set(slug(x), (recebidos.get(slug(x)) ?? 0) + 1);
  for (const [s, n] of recebidos) assert.ok(n >= 3 && n <= 7, `${s} recebe ${n} links`);
});

test('o mesmo bairro vem primeiro, até 2, e o resto segue a fila de preço da cidade', () => {
  const doAllegrato = outrosLancamentos('allegrato', VITRINE).map(slug);
  assert.deepEqual(doAllegrato.slice(0, 2), ['gioviale', 'brisas-do-japi']);
  // Depois dos dois do bairro, os seguintes da fila por preço em Jundiaí.
  assert.deepEqual(doAllegrato.slice(2), ['reserva-di-medeiros', 'vigore', 'reserva-castanheira']);
});

test('grafias diferentes do mesmo guia de bairro contam como o mesmo bairro', () => {
  // "Bonfiglioli" (Santorini) e "Jardim Bonfiglioli" (Terriá) são do guia do Vianelo Bonfiglioli.
  assert.equal(slug(outrosLancamentos('terria-by-rodrigo-faro', VITRINE)[0]), 'santorini');
  assert.equal(slug(outrosLancamentos('santorini', VITRINE)[0]), 'terria-by-rodrigo-faro');
});

test('página fora da vitrine (cadastro desligado) também ganha o bloco, sempre o mesmo', () => {
  const primeira = outrosLancamentos('altissimi', VITRINE).map(slug);
  assert.equal(primeira.length, QUANTOS_NO_BLOCO);
  assert.deepEqual(outrosLancamentos('altissimi', VITRINE).map(slug), primeira);
  assert.deepEqual(outrosLancamentos('qualquer', []), []);
});

test('preço para ordenar: o número, senão o do texto, senão nenhum', () => {
  assert.equal(precoParaOrdenar({ priceNum: 360153, price: 'a partir de R$ 363.404' }), 360153);
  assert.equal(precoParaOrdenar({ priceNum: 0, price: 'a partir de R$ 2.757.559' }), 2757559);
  assert.equal(precoParaOrdenar({ priceNum: 0, price: 'a partir de R$ 461.734,74' }), 461734);
  assert.equal(precoParaOrdenar({ priceNum: 0, price: null }), null);
});

test('HTML: link comum para cada lançamento, nome escapado, foto pelo otimizador e preço', () => {
  const html = htmlOutrosLancamentos([
    { ...VITRINE[0], name: 'Allegrato <b>&</b>', price: 'a partir de R$ 361.415' },
    { ...VITRINE[1], img: 'https://glbtwvusiaaovllxhiig.supabase.co/x/capa.jpg' },
    { ...VITRINE[2], img: 'https://faoliva.com.br/fachada.webp', price: null },
  ]);
  assert.match(html, /<h2 class="lt-ol-titulo" id="lt-ol-titulo">Outros lançamentos<\/h2>/);
  assert.match(html, /href="\/lotus-lancamentos"/);
  for (const s of ['allegrato', 'gioviale', 'brisas-do-japi']) assert.match(html, new RegExp(`<a class="lt-ol-card" href="/${s}">`));
  assert.ok(html.includes('Allegrato &lt;b&gt;&amp;&lt;/b&gt;'), 'nome sem escapar');
  assert.ok(!html.includes('<b>'), 'HTML do cadastro passou');
  assert.ok(html.includes('/_next/image?url=%2Fallegrato%2Fcapa.jpg&amp;w=384'), 'foto local sem o otimizador');
  assert.ok(html.includes('/_next/image?url=https%3A%2F%2Fglbtwvusiaaovllxhiig.supabase.co'), 'foto da Dashboard sem o otimizador');
  assert.ok(html.includes('src="https://faoliva.com.br/fachada.webp"'), 'host fora da lista do otimizador deveria ir como veio');
  assert.ok(html.includes('Valor a consultar'), 'sem preço deveria mostrar "Valor a consultar"');
  assert.equal((html.match(/loading="lazy"/g) ?? []).length, 3);
});

test('HTML: nada de endereço perigoso vindo do cadastro, e vitrine vazia não gera bloco', () => {
  const html = htmlOutrosLancamentos([
    { ...VITRINE[0], href: 'javascript:alert(1)' },
    { ...VITRINE[1], img: 'javascript:alert(1)' },
  ]);
  assert.ok(!/javascript:/i.test(html));
  assert.match(html, /href="\/gioviale"/);
  assert.equal(htmlOutrosLancamentos([]), '');
  assert.equal(htmlOutrosLancamentos([{ ...VITRINE[0], href: null }]), '');
});

test('encaixe no HTML estático: antes do <footer> de verdade, fora dos scripts', () => {
  const pagina = '<body><main>a</main><footer class="f">r</footer><script>// o <footer> surge depois\n</script></body>';
  assert.equal(comBlocoAntesDoRodape(pagina, '[B]'), '<body><main>a</main>[B]<footer class="f">r</footer><script>// o <footer> surge depois\n</script></body>');
  // dc-runtime: molde e versão montada, um <footer> em cada
  const dc = '<template><x-dc><p>a</p><footer>r</footer></x-dc></template><div id="dc-prerender"><footer data-dc-tpl="9">r</footer></div>';
  assert.equal(comBlocoAntesDoRodape(dc, '[B]'), '<template><x-dc><p>a</p>[B]<footer>r</footer></x-dc></template><div id="dc-prerender">[B]<footer data-dc-tpl="9">r</footer></div>');
  assert.equal(comBlocoAntesDoRodape('<body><p>a</p></body>', '[B]'), '<body><p>a</p>[B]</body>');
  assert.equal(comBlocoAntesDoRodape(pagina, ''), pagina);
});

test('as 15 landings estáticas têm onde encaixar o bloco: um <footer> (dois nas dc-runtime)', () => {
  for (const s of LANDINGS_HTML) {
    const html = readFileSync(join(process.cwd(), 'public', s, 'index.html'), 'utf8');
    const comBloco = comBlocoAntesDoRodape(html, '<!--BLOCO-->');
    const esperado = html.includes('<x-dc') ? 2 : 1;
    assert.equal((comBloco.match(/<!--BLOCO-->(?=<footer)/g) ?? []).length, esperado, `${s}: bloco fora do lugar`);
  }
});

test('as landings em React montam o bloco antes do rodapé, com o próprio slug', () => {
  const app = join(process.cwd(), 'app');
  const landings = readdirSync(app, { withFileTypes: true })
    .filter((e) => e.isDirectory() && isLandingDir(app, e.name))
    .map((e) => e.name);
  assert.ok(landings.length >= 23);
  for (const s of landings) {
    const pagina = readFileSync(join(app, s, 'page.tsx'), 'utf8');
    assert.ok(pagina.includes(`outrosLancamentos={<OutrosLancamentos slug="${s}" />}`), `app/${s}/page.tsx não passa o bloco com slug="${s}"`);
    assert.match(pagina, /export const revalidate = 3600;/, `app/${s}/page.tsx sem revalidate: o bloco ficaria parado na vitrine do build`);
    const componente = pagina.match(/^import (\w+) from '@\/components\/\w+';\r?\n(?=import OutrosLancamentos)/m)?.[1];
    assert.ok(componente, `app/${s}/page.tsx: componente da landing não encontrado`);
    const fonte = readFileSync(join(process.cwd(), 'components', `${componente}.tsx`), 'utf8');
    const bloco = fonte.indexOf('{outrosLancamentos}');
    assert.ok(bloco > 0 && bloco < fonte.indexOf('<footer'), `components/${componente}.tsx: {outrosLancamentos} precisa vir antes do <footer>`);
  }
});

test('next.config manda cada landing estática pela rota que põe o bloco', async () => {
  const config = (await import('../next.config.mjs')).default;
  assert.ok(config.rewrites && config.redirects, 'next.config sem rewrites ou redirects');
  const rewrites = (await config.rewrites()) as Array<{ source: string; destination: string }>;
  for (const s of LANDINGS_HTML) {
    assert.ok(
      rewrites.some((r) => r.source === `/${s}` && r.destination === `/landing-estatica/${s}`),
      `/${s} sem rewrite para /landing-estatica/${s}`,
    );
  }
  const redirects = (await config.redirects()) as Array<{ source: string; destination: string }>;
  assert.ok(redirects.some((r) => r.source === '/landing-estatica/:slug' && r.destination === '/:slug'), 'endereço interno sem redirect');
});
