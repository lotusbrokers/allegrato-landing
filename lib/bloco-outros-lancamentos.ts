import { getLancamentosList } from './lancamentos';
import { htmlOutrosLancamentos, outrosLancamentos } from './outros-lancamentos';

/**
 * O bloco "Outros lançamentos" da página `slug`, em HTML, com a vitrine de
 * agora: os cadastros publicados da Dashboard e os cards do código
 * (lib/developments.ts). '' quando não há o que mostrar.
 *
 * Fica fora de lib/outros-lancamentos.ts para o teste daquele módulo não
 * arrastar o cliente do Supabase.
 *
 * Sem `.catch`: com o Supabase fora, a leitura lança em produção e o Next
 * segue servindo a versão anterior da landing, com o bloco
 * (lib/falha-do-banco.ts). Engolindo o erro, as 38 landings ficavam 1 h com o
 * bloco só dos cards do código. No build e no dev, a vitrine cai nesses cards.
 */
export async function blocoOutrosLancamentos(slug: string): Promise<string> {
  const vitrine = await getLancamentosList();
  return htmlOutrosLancamentos(outrosLancamentos(slug, vitrine));
}
