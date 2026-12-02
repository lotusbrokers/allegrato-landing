/**
 * As listas de links do fim da home: tipos de imóvel, condomínios e cidades.
 *
 * Até 02/12/2026 eram nomes escritos à mão, herdados do layout, e todos levavam
 * a uma âncora da própria home (#comprar e #lancamentos). Nenhum chegava a uma
 * página, e 6 dos 16 condomínios nem tinham página. Agora as listas saem dos
 * dados do site, para cada link ter um destino real.
 *
 * Módulo puro (de lib/imoveis e lib/condominios, só tipos), para o teste
 * importar.
 */
import type { CondominioCard } from './condominios';
import type { ImovelBusca } from './imoveis';
import { imoveisDoRecorte, paginaDaCidade, recorteDaBusca } from './recortes-busca';

/** Um item das listas: `href` null sai como texto, sem link. */
export type LinkDaHome = { nome: string; detalhe: string | null; href: string | null };

/** O tamanho da grade do layout. */
export const LIMITE_DA_LISTA = 16;


const chave = (s: string | null | undefined) => (s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Um item da lista "Possibilidades de imóveis" e para onde ele leva:
 * - `recorte`: a página da busca por tipo e cidade (lib/recortes-busca);
 * - `tipo`: a busca filtrada pelo tipo do cadastro, comparado inteiro e sem
 *   acento, como faz o filtro da busca (passaNaBusca);
 * - `href`: um destino que tem conteúdo sempre (lançamentos, condomínios).
 */
export type ItemDeTipo =
  | { nome: string; recorte: string }
  | { nome: string; tipo: string }
  | { nome: string; href: string };

/**
 * A lista "Possibilidades de imóveis", na ordem do layout. Apartamentos e casas
 * levam à página de Jundiaí, onde está quase todo o acervo; os outros tipos, à
 * busca filtrada.
 */
export const TIPOS_DA_HOME: readonly ItemDeTipo[] = [
  { nome: 'Apartamentos à venda', recorte: 'apartamentos-em-jundiai' },
  { nome: 'Apartamentos novos', href: '/lotus-lancamentos' },
  { nome: 'Coberturas à venda', tipo: 'Cobertura' },
  { nome: 'Casas à venda', recorte: 'casas-em-jundiai' },
  { nome: 'Casas em condomínio', href: '/lotus-condominio' },
  { nome: 'Sobrados à venda', tipo: 'Sobrado' },
  { nome: 'Terrenos à venda', tipo: 'Terreno' },
  { nome: 'Áreas à venda', tipo: 'Área' },
  { nome: 'Chácaras à venda', tipo: 'Chácara' },
  { nome: 'Salas comerciais', tipo: 'Sala comercial' },
  { nome: 'Lojas à venda', tipo: 'Loja' },
  { nome: 'Galpões à venda', tipo: 'Galpão' },
];

/**
 * Cada tipo com o destino, se ele tem o que mostrar: a página do recorte ou a
 * busca filtrada só ganham link com imóvel à venda daquele tipo; sem nenhum, o
 * nome sai como texto, porque link para uma busca vazia é pior do que nenhum.
 */
export function tiposComDestino(
  itens: readonly ItemDeTipo[],
  imoveis: readonly Pick<ImovelBusca, 'fin' | 'type' | 'city'>[],
): LinkDaHome[] {
  return itens.map((item) => {
    if ('href' in item) return { nome: item.nome, detalhe: null, href: item.href };
    if ('recorte' in item) {
      const recorte = recorteDaBusca(item.recorte);
      const temImovel = recorte ? imoveisDoRecorte(imoveis, recorte).length > 0 : false;
      return { nome: item.nome, detalhe: null, href: temImovel ? `/lotus-busca/${item.recorte}` : null };
    }
    const temImovel = imoveis.some((im) => im.fin === 'comprar' && chave(im.type) === chave(item.tipo));
    return { nome: item.nome, detalhe: null, href: temImovel ? `/lotus-busca?tipo=${encodeURIComponent(item.tipo)}` : null };
  });
}

/**
 * Condomínios com imóvel à venda, do que tem mais imóveis para o que tem menos
 * (no empate, pelo nome), sem os que já estão na vitrine de cima. Assim a lista
 * leva link a páginas que a home ainda não linka, e só a condomínios em que há
 * o que comprar.
 */
export function condominiosComImoveis(
  condominios: readonly Pick<CondominioCard, 'id' | 'slug' | 'nome' | 'cidade'>[],
  imoveis: readonly Pick<ImovelBusca, 'fin' | 'condominioId'>[],
  jaNaVitrine: ReadonlySet<string>,
  limite = LIMITE_DA_LISTA,
): LinkDaHome[] {
  const aVenda = new Map<string, number>();
  for (const im of imoveis) {
    if (im.fin === 'comprar' && im.condominioId) aVenda.set(im.condominioId, (aVenda.get(im.condominioId) ?? 0) + 1);
  }
  return condominios
    .filter((c) => !jaNaVitrine.has(c.id) && (aVenda.get(c.id) ?? 0) > 0)
    .sort((a, b) => (aVenda.get(b.id) ?? 0) - (aVenda.get(a.id) ?? 0) || a.nome.localeCompare(b.nome, 'pt-BR'))
    .slice(0, limite)
    .map((c) => ({ nome: c.nome, detalhe: c.cidade, href: `/lotus-condominio/${c.slug}` }));
}

/**
 * Cada cidade com o destino que existe: a página da cidade (lib/recortes-busca);
 * sem ela, a busca filtrada pela cidade quando há imóvel à venda lá; sem
 * nenhum dos dois, só o nome, porque um link para uma busca vazia é pior do que
 * nenhum.
 */
export function cidadesComDestino(
  cidades: readonly string[],
  imoveis: readonly Pick<ImovelBusca, 'fin' | 'city'>[],
): LinkDaHome[] {
  const comImovel = new Set(imoveis.filter((im) => im.fin === 'comprar').map((im) => chave(im.city)));
  return cidades.map((nome) => {
    const pagina = paginaDaCidade(nome);
    if (pagina) return { nome, detalhe: null, href: `/lotus-busca/${pagina.slug}` };
    if (comImovel.has(chave(nome))) return { nome, detalhe: null, href: `/lotus-busca?cidade=${encodeURIComponent(nome)}` };
    return { nome, detalhe: null, href: null };
  });
}
