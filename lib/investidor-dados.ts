import { cache } from 'react';
import { tratarFalhaDoBanco } from './falha-do-banco';
import { slugParaLanding } from './landings';
import { getLancamentosList, getLancamentosRows } from './lancamentos';
import { supabase, TENANT_ID } from './supabase';
import { lerEdicao, lerEstudo, montarPagina, type Edicao, type Estudo, type PaginaDoInvestidor } from './investidor';

/**
 * Leitura dos estudos da Página do investidor (ver lib/investidor.ts): as duas
 * views da Dash, que só trazem edição publicada, juntadas com a vitrine.
 *
 * As colunas são as do pedido ao dev da Dash de 21/12/2026. Mudou lá, muda
 * aqui e em lerEstudo.
 */
const COLUNAS_DA_EDICAO = 'id, mes, publicada_em, proxima_atualizacao, resumo';

const COLUNAS_DO_ESTUDO = [
  'edicao_id, lancamento_id, perfil, entrega_prevista, o_que_mudou',
  'tir_conservador, tir_base, tir_otimista',
  'valorizacao_conservador, valorizacao_base, valorizacao_otimista',
  'aluguel_conservador, aluguel_base, aluguel_otimista',
  'lucro_conservador, lucro_base, lucro_otimista',
  'preco_m2_tabela, preco_m2_prontos, aluguel_medio, incc_aa, custos_revenda, meses_media',
  'entrada_pct, entrada_valor, parcelas_qtd, parcela_valor, reforcos_qtd, reforco_valor, chaves_pct, chaves_valor',
].join(', ');

/** PostgREST para view que não existe: PGRST205 nas versões novas, 42P01 nas antigas. */
const VIEW_AINDA_NAO_EXISTE = new Set(['PGRST205', '42P01']);

/**
 * Lê uma view da Dash.
 *
 * Até o dev da Dash criar as views, o PostgREST responde que elas não existem.
 * É o estado combinado antes da primeira edição: a página sai sem estudos,
 * só com um aviso no log.
 *
 * Qualquer outra falha segue a regra do site (lib/falha-do-banco.ts): engolir o
 * erro tiraria os estudos do ar e deixaria a página fora do Google (noindex)
 * por uma hora.
 */
async function lerView(view: string, colunas: string): Promise<unknown[]> {
  const { data, error } = await supabase.from(view).select(colunas).eq('tenant_id', TENANT_ID);
  if (!error) return data ?? [];
  if (VIEW_AINDA_NAO_EXISTE.has(error.code)) {
    console.warn(`[investidor] ${view} ainda não existe na Dash: página sem estudos`);
    return [];
  }
  return tratarFalhaDoBanco(view, error, []);
}

/**
 * A página montada. `cache` do React: generateMetadata e a página pedem a mesma
 * coisa na mesma renderização, e o banco só é lido uma vez.
 */
export const buscarEstudosDoInvestidor = cache(async (): Promise<PaginaDoInvestidor> => {
  const [edicoes, estudos, vitrine, linhas] = await Promise.all([
    lerView('portal_investidor_edicoes', COLUNAS_DA_EDICAO),
    lerView('portal_investidor_estudos', COLUNAS_DO_ESTUDO),
    getLancamentosList(),
    getLancamentosRows(),
  ]);
  // Id da linha na Dash → slug da landing, a mesma regra que dá o id dos itens
  // da vitrine (toListItem). A correção de cadastro só tira acento do nome, então
  // a linha crua dá o mesmo slug.
  const slugDoLancamento = new Map(linhas.map((l) => [l.id, slugParaLanding(l.landing_slug, l.nome)]));
  const lidos = estudos.map(lerEstudo);
  const descartados = lidos.filter((e) => e === null).length;
  if (descartados > 0) {
    console.warn(`[investidor] ${descartados} estudo(s) com número faltando ou fora do lugar ficaram fora da página`);
  }
  return montarPagina(
    edicoes.map(lerEdicao).filter((e): e is Edicao => e !== null),
    lidos.filter((e): e is Estudo => e !== null),
    vitrine,
    slugDoLancamento,
  );
});
