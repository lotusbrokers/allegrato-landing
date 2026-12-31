import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LARGURAS_CAPA_EM_TELA_CHEIA,
  fotoDaLanding,
  fotoDoTopo,
  imagemOtimizada,
  logoLotus,
  maiorVersao,
  otimizavel,
} from './imagem-otimizada.ts';

test('arquivo de public/ e hosts do feed passam pelo otimizador', () => {
  assert.equal(otimizavel('/altos-da-avenida/a005.png'), true);
  assert.equal(otimizavel('https://glbtwvusiaaovllxhiig.supabase.co/storage/v1/object/public/x/portal.jpg'), true);
  assert.equal(otimizavel('https://octodash-octo-dash.fltgo5.easypanel.host/api/v1/watermark/photos/abc/portal.jpg'), true);
});

test('o que o otimizador não aceita volta como veio', () => {
  for (const src of ['https://exemplo.com/foto.jpg', 'data:image/png;base64,AAAA', '/logo.svg', '//cdn.x/foto.jpg', '/_next/image?url=x', '', 'não é url']) {
    assert.equal(otimizavel(src), false, src);
  }
  assert.deepEqual(imagemOtimizada('https://exemplo.com/foto.jpg'), { src: 'https://exemplo.com/foto.jpg' });
});

test('srcset com as larguras pedidas e src na variante de 1080', () => {
  const r = imagemOtimizada('/altos-da-avenida/a005.png');
  assert.equal(r.src, '/_next/image?url=%2Faltos-da-avenida%2Fa005.png&w=1080&q=72');
  assert.equal(
    r.srcSet,
    [640, 828, 1080, 1200, 1920].map((w) => `/_next/image?url=%2Faltos-da-avenida%2Fa005.png&w=${w}&q=72 ${w}w`).join(', '),
  );
  const capa = imagemOtimizada('/home-hero-jundiai.jpg', LARGURAS_CAPA_EM_TELA_CHEIA);
  assert.equal(capa.src, '/_next/image?url=%2Fhome-hero-jundiai.jpg&w=1080&q=72');
  assert.deepEqual(capa.srcSet?.split(', ').map((c) => c.split(' ')[1]), ['640w', '1080w', '1920w']);
  const pequeno = imagemOtimizada('/x.jpg', [640], 60);
  assert.equal(pequeno.src, '/_next/image?url=%2Fx.jpg&w=640&q=60');
});

test('logo da Lotus: larguras pequenas (imageSizes do Next), qualidade alta e sizes fixo', () => {
  const r = logoLotus();
  assert.equal(r.src, '/_next/image?url=%2Flogo-lotus-dourado.png&w=384&q=90');
  assert.equal(r.srcSet, '/_next/image?url=%2Flogo-lotus-dourado.png&w=256&q=90 256w, /_next/image?url=%2Flogo-lotus-dourado.png&w=384&q=90 384w');
  assert.equal(r.sizes, '91px');
});

test('foto de landing: o celular tem versões menores e o original continua no src', () => {
  const foto = fotoDaLanding('/maita/a.webp');
  assert.equal(foto.src, '/maita/a.webp');
  assert.equal(foto.sizes, '100vw');
  assert.deepEqual(foto.srcSet?.split(', '), [
    '/_next/image?url=%2Fmaita%2Fa.webp&w=640&q=72 640w',
    '/_next/image?url=%2Fmaita%2Fa.webp&w=828&q=72 828w',
    '/_next/image?url=%2Fmaita%2Fa.webp&w=1200&q=72 1200w',
    '/maita/a.webp 2000w',
  ]);
});

test('foto de landing: a largura medida vale só no celular', () => {
  assert.equal(fotoDaLanding('/maita/a.webp', 145).sizes, '(max-width: 760px) 145vw, 100vw');
});

test('foto do topo: duas versões no celular e o original no computador', () => {
  const topo = fotoDoTopo('/maita/a.webp');
  assert.equal(topo.src, '/maita/a.webp');
  assert.equal(topo.sizes, '(max-width: 760px) 145vw, 2000px');
  assert.deepEqual(topo.srcSet?.split(', ').map((c) => c.split(' ')[1]), ['1080w', '1920w', '2000w']);
  assert.deepEqual(fotoDoTopo('https://exemplo.com/foto.jpg'), { src: 'https://exemplo.com/foto.jpg' });
});

test('foto de landing que o otimizador não aceita fica só com o src', () => {
  assert.deepEqual(fotoDaLanding('https://exemplo.com/foto.jpg', 80), { src: 'https://exemplo.com/foto.jpg' });
});

test('a janela de ampliar abre o maior arquivo da foto', () => {
  const landing = fotoDaLanding('/maita/planta.webp');
  assert.equal(maiorVersao({ src: landing.src, srcset: landing.srcSet ?? '' }), '/maita/planta.webp');
  const portal = imagemOtimizada('/altos-da-avenida/a005.png');
  assert.match(maiorVersao({ src: portal.src, srcset: portal.srcSet ?? '' }), /w=1920&q=72$/);
  assert.equal(maiorVersao({ src: '/planta.webp', srcset: '' }), '/planta.webp');
});
