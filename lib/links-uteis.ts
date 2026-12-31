import type { LancamentoListItem } from './lancamentos';

/** Um lançamento na lista de /links-uteis: o nome, onde fica e a página dele. */
export type LancamentoNosLinks = { nome: string; lugar: string; href: string };

/**
 * Os lançamentos de /links-uteis, um a um: os da vitrine que têm página, em
 * ordem alfabética, porque quem chega do Instagram procura pelo nome.
 *
 * Em Jundiaí o lugar é só o bairro. Fora dela vai a cidade junto, para ninguém
 * abrir a página achando que fica em Jundiaí.
 */
export function lancamentosNosLinks(
  vitrine: readonly Pick<LancamentoListItem, 'name' | 'neighborhood' | 'city' | 'href'>[],
): LancamentoNosLinks[] {
  return vitrine
    .flatMap(({ name, neighborhood, city, href }) => {
      if (!href) return [];
      const lugar = city === 'Jundiaí' && neighborhood ? neighborhood : [neighborhood, city].filter(Boolean).join(' · ');
      return [{ nome: name, lugar, href }];
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
