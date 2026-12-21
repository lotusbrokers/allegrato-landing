import { getLancamentosList } from './lancamentos';
import { htmlOutrosLancamentos, outrosLancamentos } from './outros-lancamentos';

/**
 * O bloco "Outros lançamentos" da página `slug`, em HTML, com a vitrine de
 * agora: os cadastros publicados da Dashboard e os cards do código
 * (lib/developments.ts). '' quando não há o que mostrar.
 *
 * Fica fora de lib/outros-lancamentos.ts para o teste daquele módulo não
 * arrastar o cliente do Supabase. Banco fora do ar não derruba a página: a
 * vitrine cai nos cards do código, e um erro inesperado só tira o bloco.
 */
export async function blocoOutrosLancamentos(slug: string): Promise<string> {
  const vitrine = await getLancamentosList().catch((e) => {
    console.error('[outros-lancamentos] vitrine indisponível:', e);
    return [];
  });
  return htmlOutrosLancamentos(outrosLancamentos(slug, vitrine));
}
