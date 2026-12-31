/**
 * Fotos via o otimizador de imagens do Next (/_next/image): converte para
 * WebP/AVIF conforme o navegador aceita, redimensiona para a largura pedida e
 * comprime — com cache no servidor. É o caminho para as fotos do feed (Storage
 * e serviço de marca d'água), que chegam como JPEG de 1280px e ~150 KB cada,
 * e para os arquivos de public/ pesados demais (um PNG de 3 MB na home).
 *
 * Só entra o que o otimizador aceita: caminhos de public/ e os hosts liberados
 * em `images.remotePatterns` (next.config.mjs). Qualquer outra URL volta como
 * veio — um host fora da lista responderia 400.
 *
 * Módulo sem dependências, para o teste importar a função pura.
 */

/** Espelha `images.remotePatterns` de next.config.mjs. */
const HOSTS_LIBERADOS = [
  'octodash-octo-dash.fltgo5.easypanel.host',
  'glbtwvusiaaovllxhiig.supabase.co',
  'i.postimg.cc',
  'vvcconstrutora.com.br',
];

/**
 * Larguras do srcset, tiradas dos `deviceSizes` padrão do Next (640, 750, 828,
 * 1080, 1200, 1920, 2048, 3840). O otimizador aceita só estas e as de
 * `imageSizes` (16, 32, 48, 64, 96, 128, 256, 384) — ícones e logos pequenos
 * passam as menores explicitamente.
 *
 * O navegador baixa a primeira largura igual ou maior que a da foto na tela
 * vezes a densidade da tela. Até 10/12/2026 a lista era 640, 1080 e 1920, e no
 * celular o salto pesava: o do teste do PageSpeed (412 px, densidade 1,75)
 * precisa de 721 px e baixava a de 1080; o iPhone (390 px, densidade 3) precisa
 * de 1170 e baixava a de 1920. A foto do topo do guia do bairro tinha 137 KB e
 * 237 KB; com 828 e 1200 na lista, fica com 89 KB e 160 KB. Cada largura a mais
 * é uma versão a mais no cache do otimizador (ver images em next.config.mjs).
 */
export const LARGURAS_PADRAO = [640, 828, 1080, 1200, 1920];

/**
 * Capa que ocupa a altura da tela no celular (home, Doppio, Altos da Avenida,
 * Lotus Links). Com object-fit: cover, a foto deitada aparece de 3 a 5 vezes
 * mais larga que o celular, e `sizes="100vw"` já pede menos do que ela
 * precisa. Estas ficam com os degraus antigos, que no celular baixam a de 1080
 * ou a de 1920: com 828 ou 1200 elas perderiam nitidez.
 */
export const LARGURAS_CAPA_EM_TELA_CHEIA = [640, 1080, 1920];

/**
 * `sizes` da capa do guia do bairro e do condomínio: caixa dentro da coluna de
 * 1200px, com 32px de margem de cada lado (20px até 760px, regra de section
 * em styles/base.css) e altura clamp(320px, 42vw, 460px).
 *
 * Até 760px fica "100vw": a caixa tem 320px de altura e a foto deitada,
 * recortada pelo object-fit: cover, aparece mais larga que a caixa — pedir só
 * a largura da caixa tiraria nitidez no celular. Acima disso a caixa é mais
 * deitada que a foto e a largura dela manda. Com "100vw" em tudo, o computador
 * de 1366 ou 1920px baixava a de 1920 para uma caixa de no máximo 1136px; com
 * este, baixa a de 1200. No celular a escolha não muda.
 */
export const SIZES_CAPA_NA_COLUNA = '(max-width: 760px) 100vw, (max-width: 1200px) calc(100vw - 64px), 1136px';

const QUALIDADE_PADRAO = 72;

export function otimizavel(src: string | null | undefined): boolean {
  if (!src || src.startsWith('data:') || /\.(svg|gif)(\?|#|$)/i.test(src)) return false;
  if (src.startsWith('/')) return !src.startsWith('//') && !src.startsWith('/_next/');
  try {
    return HOSTS_LIBERADOS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

/**
 * `src` (a variante de 1080px, para navegador sem srcset) e `srcSet` com as
 * larguras pedidas. Sem `srcSet` quando a imagem não passa pelo otimizador.
 */
/**
 * Logo da Lotus (public/logo-lotus-dourado.png, PNG de 800x300 e 39 KB) nas
 * larguras que os 34px de altura pedem (~91px; 256/384 cobrem DPR 2 e 3).
 * Aparece em todo cabeçalho e rodapé; como o React pré-carrega toda <img>
 * eager, cada KB dele disputa banda com a imagem LCP em 4G lento.
 */
export function logoLotus(): { src: string; srcSet?: string; sizes: string } {
  return { ...imagemOtimizada('/logo-lotus-dourado.png', [256, 384], 90), sizes: '91px' };
}

export function imagemOtimizada(
  src: string,
  larguras: number[] = LARGURAS_PADRAO,
  qualidade: number = QUALIDADE_PADRAO,
): { src: string; srcSet?: string } {
  if (!otimizavel(src)) return { src };
  const url = (w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=${qualidade}`;
  const padrao = larguras.includes(1080) ? 1080 : larguras[larguras.length - 1];
  return { src: url(padrao), srcSet: larguras.map((w) => `${url(w)} ${w}w`).join(', ') };
}

/** Versões que o celular pode baixar; acima delas vem o arquivo original. */
const LARGURAS_NO_CELULAR = [640, 828, 1200];
/**
 * Largura declarada do original no srcset: o teto das fotos das landings (os
 * scripts otimizar-fotos-landing). Serve só para o navegador escolher; quem
 * manda no tamanho da foto na tela é o CSS dela.
 */
const LARGURA_DO_ORIGINAL = 2000;

/**
 * Foto de landing: o celular baixa uma versão do tamanho em que ela aparece, e
 * o computador continua com o arquivo original.
 *
 * Em 31/12/2026, no celular do PageSpeed, mais da metade do que as 39 landings
 * baixavam era tamanho que a tela não usava: quase tudo foto de 2000 px aberta
 * numa caixa de 400 a 700.
 *
 * `noCelular` é a largura da foto na tela, em % da largura do celular. Foto
 * recortada numa caixa alta (object-fit: cover) passa de 100: conta a largura
 * da foto inteira, não a da caixa. Na dúvida, 100.
 *
 * O navegador baixa a primeira versão igual ou maior que o pedido, e passar 1 px
 * já leva à seguinte, com o dobro do peso. Por isso os valores são a medida
 * menos 3%: foto com a margem da página dos dois lados ocupa 90%, e aqui é 87.
 *
 * O `src` é sempre o original: é ele que as janelas de ampliar abrem. Quem troca
 * a foto por código (`imagem.src = …`) troca o `srcset` junto, senão o navegador
 * continua mostrando a anterior.
 */
export function fotoDaLanding(
  src: string,
  noCelular = 100,
  larguras: number[] = LARGURAS_NO_CELULAR,
): { src: string; srcSet?: string; sizes?: string } {
  if (!otimizavel(src)) return { src };
  const { srcSet } = imagemOtimizada(src, larguras);
  return {
    src,
    srcSet: `${srcSet}, ${src} ${LARGURA_DO_ORIGINAL}w`,
    sizes: noCelular === 100 ? '100vw' : `(max-width: 760px) ${noCelular}vw, 100vw`,
  };
}

/**
 * A foto do topo, que no celular ocupa a altura da tela: deitada, ela aparece
 * de 3 a 5 vezes mais larga que a tela. Com 145vw, as telas densas (iPhone,
 * Galaxy) baixam a versão de 1920 e as outras, a de 1080; com a de 1080 em todas,
 * os prédios perdiam nitidez. No computador vai sempre o original.
 */
export function fotoDoTopo(src: string): { src: string; srcSet?: string; sizes?: string } {
  if (!otimizavel(src)) return { src };
  return { ...fotoDaLanding(src, 100, [1080, 1920]), sizes: `(max-width: 760px) 145vw, ${LARGURA_DO_ORIGINAL}px` };
}

/**
 * O maior arquivo de uma foto com srcset, para a janela de ampliar: o
 * `currentSrc` é a versão do tamanho da tela, e nela as cotas da planta não se
 * leem. As listas do site vão sempre da menor para a maior.
 */
export function maiorVersao(foto: { src: string; srcset: string }): string {
  const ultima = foto.srcset.split(/,\s+/).pop()?.trim().split(/\s+/)[0];
  return ultima || foto.src;
}
