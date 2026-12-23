/**
 * Lançamentos vendidos em lote, para o bloco `loteamentos` do blog.
 *
 * O cadastro não diz que o empreendimento é de lotes: `tipo_dorms` vem vazio em
 * todos (ver lib/filtros-lancamentos.ts). O sinal é o texto das metragens, como
 * "Lotes a partir de 250 m²" ou "Loteamento fechado". Em 23/12/2026 ele achava
 * os 8 loteamentos entre os 38 lançamentos da vitrine, e nenhum prédio.
 *
 * Módulo puro, sem o client do Supabase, para o teste importar direto.
 */
const VENDIDO_EM_LOTE = /\b(lotes?|loteamento)\b/i;

/**
 * Os lançamentos de lote que têm página. Os endereços em `primeiro` abrem a
 * lista, nessa ordem; os outros seguem na ordem da vitrine.
 */
export function loteamentos<T extends { specs: string; href: string | null }>(lancamentos: T[], primeiro: string[]): T[] {
  const posicao = (l: T) => {
    const i = primeiro.indexOf(l.href ?? '');
    return i < 0 ? primeiro.length : i;
  };
  return lancamentos
    .filter((l) => l.href && VENDIDO_EM_LOTE.test(l.specs))
    .sort((a, b) => posicao(a) - posicao(b));
}
