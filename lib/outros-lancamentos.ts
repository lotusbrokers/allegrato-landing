/**
 * "Outros lançamentos": o bloco no fim de cada página de lançamento, com links
 * para outros cinco.
 *
 * Por que existe (pedido da Lotus em 15/12/2026): nenhuma página de lançamento
 * linkava outra. Quase todo link de entrada vinha das páginas de condomínio, e
 * na varredura de 15/12 o Best View tinha 2, o Forest Houses 3 e o Vinhas da
 * Invernada 5, contra 20 do Allegrato. Página com pouco link interno o Google
 * entende como pouco importante.
 *
 * A escolha é uma roda, como as outras listas de "veja também" do site
 * (lib/girar). Todos os lançamentos da vitrine ficam numa fila ordenada por
 * cidade (a de mais lançamentos primeiro) e, dentro dela, por preço. Cada
 * página mostra primeiro até 2 do mesmo bairro e completa com os que vêm logo
 * depois dela na fila: mesma cidade e faixa de preço parecida. Na roda, cada
 * lançamento aparece nos blocos de 4 a 7 páginas (vitrine de 15/12/2026; o 7
 * vem da landing que está fora da vitrine). Se cada página mostrasse
 * os "mais parecidos", os de bairro cheio (Medeiros tem 5) levariam os links
 * de todos, e quem já tinha pouco link continuaria sem.
 *
 * Módulo puro, sem banco: as páginas buscam a vitrine (getLancamentosList) e
 * passam para cá. O HTML sai daqui como texto porque é o mesmo nas landings
 * em React (components/OutrosLancamentos.tsx) e nas de HTML estático
 * (app/landing-estatica/[slug]/route.ts). Uma marcação só, com um lugar só
 * para mudar.
 */
import { guiaDoBairro } from './bairros';
import { girar } from './girar';
import { imagemOtimizada } from './imagem-otimizada';
import { SEM_PRECO } from './preco-sob-consulta';

/** O que o bloco usa de um item da vitrine (LancamentoListItem). */
export type LancamentoDaVitrine = {
  name: string;
  neighborhood: string;
  city: string;
  priceNum: number;
  price: string | null;
  img: string | null;
  href: string | null;
};

/** Quantos lançamentos o bloco mostra. A Lotus pediu de 4 a 6. */
export const QUANTOS_NO_BLOCO = 5;

/** Até quantos do mesmo bairro entram antes dos de preço parecido. */
const MAXIMO_DO_MESMO_BAIRRO = 2;

const semAcento = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const slugDe = (l: LancamentoDaVitrine) => (l.href ?? '').replace(/^\//, '');

/**
 * Bairro para comparar dois lançamentos. Passa pelo guia do bairro, que junta
 * as grafias de um mesmo lugar: o Santorini está na Dashboard como
 * "Bonfiglioli" e o Terriá como "Jardim Bonfiglioli", e os dois são do guia do
 * Vianelo Bonfiglioli. Sem guia, vale o nome como veio.
 */
function chaveDoBairro(l: LancamentoDaVitrine): string {
  const guia = guiaDoBairro(l.neighborhood, l.city);
  return `${semAcento(l.city)}|${guia ? guia.slug : semAcento(l.neighborhood)}`;
}

/**
 * Preço para ordenar. Alguns cadastros trazem só o texto ("a partir de
 * R$ 2.757.559", Terrace) e não o número; sem nenhum dos dois, null.
 */
export function precoParaOrdenar(l: Pick<LancamentoDaVitrine, 'priceNum' | 'price'>): number | null {
  if (l.priceNum > 0) return l.priceNum;
  const reais = l.price?.match(/R\$\s*([\d.]+)/)?.[1];
  const valor = reais ? Number(reais.replace(/\./g, '')) : 0;
  return valor > 0 ? valor : null;
}

/**
 * A fila da roda: cidade (a de mais lançamentos primeiro, empate pelo nome),
 * preço (sem preço no fim da cidade) e nome. Assim o vizinho de fila é da
 * mesma cidade e de preço parecido.
 */
function filaDaRoda<T extends LancamentoDaVitrine>(vitrine: readonly T[]): T[] {
  const porCidade = new Map<string, number>();
  for (const l of vitrine) porCidade.set(semAcento(l.city), (porCidade.get(semAcento(l.city)) ?? 0) + 1);
  const preco = (l: T) => precoParaOrdenar(l) ?? Number.POSITIVE_INFINITY;
  return [...vitrine].sort(
    (a, b) =>
      (porCidade.get(semAcento(b.city)) ?? 0) - (porCidade.get(semAcento(a.city)) ?? 0) ||
      semAcento(a.city).localeCompare(semAcento(b.city)) ||
      preco(a) - preco(b) ||
      a.name.localeCompare(b.name, 'pt-BR'),
  );
}

/** Posição fixa para a página que não está na vitrine (sem cadastro publicado). */
function posicaoPeloSlug(slug: string, tamanho: number): number {
  let soma = 0;
  for (const c of slug) soma = (soma * 31 + c.charCodeAt(0)) % 100_003;
  return tamanho > 0 ? soma % tamanho : 0;
}

/**
 * Os lançamentos do bloco da página `slug`, na ordem em que aparecem: até 2
 * do mesmo bairro e depois os seguintes da roda. Nunca a própria página.
 *
 * A página fora da vitrine (cadastro desligado na Dashboard e sem card no
 * código) também ganha o bloco: entra na roda numa posição tirada do slug.
 */
export function outrosLancamentos<T extends LancamentoDaVitrine>(
  slug: string,
  vitrine: readonly T[],
  quantos: number = QUANTOS_NO_BLOCO,
): T[] {
  const fila = filaDaRoda(vitrine.filter((l) => slugDe(l) !== ''));
  const aqui = fila.findIndex((l) => slugDe(l) === slug);
  const atual = aqui >= 0 ? fila[aqui] : null;
  const seguintes = girar(fila, aqui >= 0 ? aqui + 1 : posicaoPeloSlug(slug, fila.length)).filter(
    (l) => slugDe(l) !== slug,
  );
  const bairro = atual ? chaveDoBairro(atual) : null;
  const doBairro = bairro ? seguintes.filter((l) => chaveDoBairro(l) === bairro).slice(0, MAXIMO_DO_MESMO_BAIRRO) : [];
  return [...doBairro, ...seguintes.filter((l) => !doBairro.includes(l))].slice(0, quantos);
}

const escapar = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Só caminho do próprio site ou endereço http(s): nada de `javascript:` vindo do cadastro. */
const enderecoSeguro = (url: string) => /^(\/(?!\/)|https?:\/\/)/i.test(url);

/**
 * Estilo do bloco, todo sob o id próprio (#lt-ol). O CSS de cada landing é
 * global e tem regras largas, algumas presas a um id: o Vigóre zera margem e
 * espaçamento de tudo com `#vg-root *`, que vence qualquer seletor só de
 * classes. O bloco precisa ficar igual nas 38. Sem <section> e sem style= no
 * HTML, porque o base.css mexe nos dois no celular.
 */
const CSS = `
aside#lt-ol{box-sizing:border-box;display:block;width:100%;margin:0;padding:72px 32px;background:#f7f2e8;color:#15241c;font-family:'Hanken Grotesk',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:left;letter-spacing:normal;text-transform:none}
#lt-ol .lt-ol-dentro{box-sizing:border-box;max-width:1200px;margin:0 auto}
#lt-ol .lt-ol-topo{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 24px;margin:0 0 26px}
#lt-ol .lt-ol-titulo{margin:0;padding:0;font-family:'Fraunces',Georgia,'Times New Roman',serif;font-weight:300;font-style:normal;font-size:clamp(24px,2.6vw,32px);line-height:1.15;color:#15241c;letter-spacing:normal;text-transform:none}
#lt-ol .lt-ol-todos{font-size:14px;font-weight:600;color:#8a6a2f;text-decoration:none;border-bottom:1px solid rgba(138,106,47,.35);padding-bottom:2px}
#lt-ol .lt-ol-todos:hover{color:#15241c;border-bottom-color:#15241c}
#lt-ol .lt-ol-lista{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px}
#lt-ol .lt-ol-item{margin:0;padding:0;min-width:0}
#lt-ol .lt-ol-item::before,#lt-ol .lt-ol-item::marker{content:none}
#lt-ol .lt-ol-card{display:flex;flex-direction:column;height:100%;background:#fff;border-radius:16px;overflow:hidden;color:#15241c;text-decoration:none;box-shadow:0 14px 36px -32px rgba(21,36,28,.32);transition:transform .25s ease}
#lt-ol .lt-ol-card:hover{transform:translateY(-3px)}
#lt-ol .lt-ol-foto{position:relative;display:block;aspect-ratio:16/10;background:#1d3a2c;overflow:hidden}
#lt-ol .lt-ol-foto img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;margin:0;object-fit:cover;border-radius:0}
#lt-ol .lt-ol-texto{display:block;padding:14px 16px 16px}
#lt-ol .lt-ol-nome{display:block;font-family:'Fraunces',Georgia,'Times New Roman',serif;font-size:18px;font-weight:400;line-height:1.15;color:#15241c;margin:0 0 4px}
#lt-ol .lt-ol-onde{display:block;font-size:12.5px;line-height:1.4;color:#5f7a68}
#lt-ol .lt-ol-preco{display:block;margin-top:8px;font-size:13.5px;font-weight:600;line-height:1.3;color:#8a6a2f}
@media (max-width:1000px){
#lt-ol .lt-ol-lista{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media (max-width:640px){
aside#lt-ol{padding:52px 20px}
#lt-ol .lt-ol-lista{grid-template-columns:1fr;gap:12px}
#lt-ol .lt-ol-card{flex-direction:row;align-items:stretch}
#lt-ol .lt-ol-foto{flex:0 0 112px;aspect-ratio:auto;min-height:96px}
#lt-ol .lt-ol-texto{padding:12px 14px;align-self:center}
}
`.trim();

/** A foto do card pelo otimizador, quando ele aceita o endereço (lib/imagem-otimizada). */
function htmlDaFoto(l: LancamentoDaVitrine): string {
  if (!l.img || !enderecoSeguro(l.img)) return '';
  const { src, srcSet } = imagemOtimizada(l.img, [384, 640, 828]);
  const conjunto = srcSet ? ` srcset="${escapar(srcSet)}" sizes="(max-width: 640px) 112px, (max-width: 1000px) 31vw, 230px"` : '';
  return `<img src="${escapar(src)}"${conjunto} alt="" width="640" height="400" loading="lazy" decoding="async">`;
}

/**
 * O bloco em HTML (estilo junto), ou '' sem nenhum lançamento: a seção some
 * em vez de aparecer vazia. Os links são <a> comuns, de propósito: cada
 * landing abre num documento novo e o CSS de uma não vaza para a outra (ver o
 * caso Resort Prime e Gran Ville, 07/12/2026).
 */
export function htmlOutrosLancamentos(itens: readonly LancamentoDaVitrine[]): string {
  const cards = itens
    .filter((l) => l.href && enderecoSeguro(l.href))
    .map((l) => {
      const onde = [l.neighborhood, l.city].filter(Boolean).join(', ');
      return (
        `<li class="lt-ol-item"><a class="lt-ol-card" href="${escapar(l.href as string)}">` +
        `<span class="lt-ol-foto">${htmlDaFoto(l)}</span>` +
        `<span class="lt-ol-texto"><span class="lt-ol-nome">${escapar(l.name)}</span>` +
        (onde ? `<span class="lt-ol-onde">${escapar(onde)}</span>` : '') +
        `<span class="lt-ol-preco">${escapar(l.price ?? SEM_PRECO)}</span></span></a></li>`
      );
    });
  if (cards.length === 0) return '';
  return (
    `<style data-lt-outros-lancamentos>${CSS}</style>` +
    `<aside class="lt-ol" id="lt-ol" aria-labelledby="lt-ol-titulo" data-lt-outros-lancamentos>` +
    `<div class="lt-ol-dentro"><div class="lt-ol-topo">` +
    `<h2 class="lt-ol-titulo" id="lt-ol-titulo">Outros lançamentos</h2>` +
    `<a class="lt-ol-todos" href="/lotus-lancamentos">Ver todos os lançamentos</a></div>` +
    `<ul class="lt-ol-lista">${cards.join('')}</ul></div></aside>`
  );
}

/**
 * A landing de HTML estático com o bloco antes do rodapé dela.
 *
 * Conta só os <footer> de verdade, fora de <script>: os scripts da Lotus
 * falam de "<footer>" nos comentários. A Altissimi e a Vila Triunfo (formato
 * dc-runtime) têm dois: um no molde que o navegador monta e um na versão já
 * montada que o robô lê (scripts/pre-renderizar-landing.mjs). O bloco entra
 * nos dois, para aparecer no mesmo lugar para quem roda JavaScript e para quem
 * não roda. Sem <footer> nenhum, vai para o fim do <body>.
 */
export function comBlocoAntesDoRodape(html: string, bloco: string): string {
  if (!bloco) return html;
  const scripts: Array<[number, number]> = [];
  for (const m of html.matchAll(/<script\b[\s\S]*?<\/script>/gi)) scripts.push([m.index, m.index + m[0].length]);
  const dentroDeScript = (i: number) => scripts.some(([ini, fim]) => i > ini && i < fim);
  const rodapes = [...html.matchAll(/<footer[\s>]/gi)].map((m) => m.index).filter((i) => !dentroDeScript(i));
  if (rodapes.length === 0) {
    const fimDoCorpo = html.lastIndexOf('</body>');
    return fimDoCorpo >= 0 ? html.slice(0, fimDoCorpo) + bloco + html.slice(fimDoCorpo) : html + bloco;
  }
  let resultado = html;
  for (const i of rodapes.reverse()) resultado = resultado.slice(0, i) + bloco + resultado.slice(i);
  return resultado;
}
