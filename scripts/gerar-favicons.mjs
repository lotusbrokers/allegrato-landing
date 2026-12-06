/**
 * Favicon da Lotus (aba do navegador, favoritos, tela inicial do celular e
 * resultado da Pesquisa Google), gerado do símbolo do logo oficial:
 * public/logo-lotus-dourado.png, o mesmo do cabeçalho e do JSON-LD. O script só
 * recorta o símbolo (sem o "LOTUS BROKERS"), centraliza num quadrado e reduz.
 * Nada é redesenhado.
 *
 *   node scripts/gerar-favicons.mjs
 *
 * Grava em public/, com os nomes declarados em ICONES_DO_SITE (lib/site.ts):
 *  - favicon.ico           16, 32 e 48 px. É o endereço que todo navegador pede
 *                          sozinho, inclusive nas landings em HTML de public/,
 *                          que não passam pelo app/layout.tsx;
 *  - favicon-96x96.png     o ícone do resultado da pesquisa (o Google pede
 *                          quadrado e recomenda mais de 48 px);
 *  - favicon-192x192.png   atalho na tela inicial do Android;
 *  - apple-touch-icon.png  180 px, atalho na tela inicial do iPhone e do iPad.
 *                          Tem fundo: o iOS pinta de preto o que é transparente.
 *                          O fundo é o creme do logo oficial "fundo claro"
 *                          (Logo Lotus fundo claro em pé.ai), com o símbolo em
 *                          80% do quadrado, longe do canto que o iOS arredonda.
 *
 * Sem versão SVG: o arquivo-mestre (.ai) mistura vetor com efeitos em imagem a
 * 300 ppi, e o SVG exportado dele passa de 1 MB; redesenhar em vetor mudaria o
 * símbolo. A Pesquisa Google também não aceita SVG como favicon (aceita BMP,
 * GIF, ICO, PNG, JPEG, PPM e TIFF, pela documentação de 05/11/2026).
 *
 * Se o logo mudar: trocar o PNG, rodar de novo e manter os nomes dos arquivos,
 * porque o Google pede que o endereço do favicon seja estável.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const LOGO = 'public/logo-lotus-dourado.png';
const PASTA = 'public';
/** Pixel com alfa até este valor conta como fundo (sombra quase invisível). */
const ALFA_MINIMO = 8;
/** #E0DCCA, medido no fundo do logo oficial "fundo claro". */
const CREME = { r: 224, g: 220, b: 202 };
const MARGEM_APPLE = 0.1;

/**
 * Caixa do símbolo: o primeiro bloco de colunas com tinta, da esquerda para a
 * direita. O texto do logo começa depois de uma faixa de colunas vazias.
 */
function caixaDoSimbolo({ data, info }) {
  const temTinta = (x, y) => data[(y * info.width + x) * info.channels + 3] > ALFA_MINIMO;
  const colunaTemTinta = (x) => {
    for (let y = 0; y < info.height; y++) if (temTinta(x, y)) return true;
    return false;
  };
  let esquerda = 0;
  while (esquerda < info.width && !colunaTemTinta(esquerda)) esquerda++;
  let direita = esquerda;
  while (direita < info.width && colunaTemTinta(direita)) direita++;
  let topo = info.height;
  let base = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = esquerda; x < direita; x++) {
      if (!temTinta(x, y)) continue;
      topo = Math.min(topo, y);
      base = Math.max(base, y);
      break;
    }
  }
  if (direita === esquerda || base < topo) throw new Error(`Não achei o símbolo em ${LOGO}.`);
  return { left: esquerda, top: topo, width: direita - esquerda, height: base - topo + 1 };
}

/** ICO com as imagens em PNG dentro (aceito por todos os navegadores atuais). */
function montarIco(imagens) {
  const cabecalho = Buffer.alloc(6);
  cabecalho.writeUInt16LE(0, 0); // reservado
  cabecalho.writeUInt16LE(1, 2); // 1 = ícone
  cabecalho.writeUInt16LE(imagens.length, 4);
  const entradas = Buffer.alloc(16 * imagens.length);
  let posicao = cabecalho.length + entradas.length;
  imagens.forEach(({ lado, png }, i) => {
    const e = i * 16;
    entradas.writeUInt8(lado, e); // largura (até 255)
    entradas.writeUInt8(lado, e + 1); // altura
    entradas.writeUInt8(0, e + 2); // sem paleta
    entradas.writeUInt8(0, e + 3); // reservado
    entradas.writeUInt16LE(1, e + 4); // planos
    entradas.writeUInt16LE(32, e + 6); // bits por pixel
    entradas.writeUInt32LE(png.length, e + 8);
    entradas.writeUInt32LE(posicao, e + 12);
    posicao += png.length;
  });
  return Buffer.concat([cabecalho, entradas, ...imagens.map((imagem) => imagem.png)]);
}

const logo = await sharp(LOGO).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const caixa = caixaDoSimbolo(logo);
const lado = Math.max(caixa.width, caixa.height);
const quadrado = await sharp(LOGO)
  .extract(caixa)
  .extend({
    top: Math.floor((lado - caixa.height) / 2),
    bottom: Math.ceil((lado - caixa.height) / 2),
    left: Math.floor((lado - caixa.width) / 2),
    right: Math.ceil((lado - caixa.width) / 2),
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

const pngTransparente = (tamanho) =>
  sharp(quadrado).resize(tamanho, tamanho).ensureAlpha().png({ compressionLevel: 9 }).toBuffer();

const gravar = (nome, dados) => {
  writeFileSync(join(PASTA, nome), dados);
  console.log(`${join(PASTA, nome)}: ${dados.length} bytes`);
};

console.log(`Símbolo em ${LOGO}: ${caixa.width}x${caixa.height} px a partir de (${caixa.left}, ${caixa.top}).`);

const tamanhosDoIco = [16, 32, 48];
gravar('favicon.ico', montarIco(await Promise.all(tamanhosDoIco.map(async (t) => ({ lado: t, png: await pngTransparente(t) })))));
gravar('favicon-96x96.png', await pngTransparente(96));
gravar('favicon-192x192.png', await pngTransparente(192));

const ladoApple = 180;
const simboloApple = Math.round(ladoApple * (1 - 2 * MARGEM_APPLE));
gravar(
  'apple-touch-icon.png',
  await sharp({ create: { width: ladoApple, height: ladoApple, channels: 3, background: CREME } })
    .composite([{ input: await pngTransparente(simboloApple), gravity: 'centre' }])
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer(),
);
