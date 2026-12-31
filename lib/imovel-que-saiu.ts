/**
 * Para onde vai quem chega a um imóvel que saiu do site (vendido, retirado ou
 * não aprovado na Dashboard).
 *
 * A REGRA (roteiro de SEO de 12/2026, tarefa 21): redirecionamento TEMPORÁRIO
 * (307) para a página do condomínio dele; sem ela, para o guia do bairro; sem
 * os dois, para a busca do mesmo tipo. Do imóvel que saiu só sobra o código: o
 * prefixo dele diz o tipo, e o condomínio e o bairro vêm do que o site guardou
 * enquanto a página existia (lib/lugar-dos-imoveis.ts). Até 31/12/2026 todos
 * iam para a busca, que não tem relação com o imóvel que a pessoa procurou.
 *
 * Por que 307 e não 308: o imóvel some da view portal_imoveis quando deixa de
 * estar aprovado, e pode voltar (AP0685 e AP0686 saíram de um dia para o
 * outro em 04/11/2026). O navegador guarda um 308 e continuaria mandando a
 * pessoa para outra página mesmo depois da volta; o 307 não fica guardado. Para
 * o Google tanto faz: a URL sai do índice, e o destino já está nele.
 *
 * Módulo puro, para o teste importar sem o cliente do Supabase.
 */

/** Prefixo do código do imóvel → valor do filtro `tipo` da busca. */
const TIPO_DO_PREFIXO: Record<string, string> = {
  AP: 'Apartamento',
  CA: 'Casa',
  TE: 'Terreno',
};

/** `condominio` e `guia` são os slugs das páginas que ainda existem no site. */
export function destinoDoImovelQueSaiu(
  codigo: string,
  { condominio, guia }: { condominio?: string | null; guia?: string | null } = {},
): string {
  if (condominio) return `/lotus-condominio/${condominio}`;
  if (guia) return `/lotus-bairro/${guia}`;
  const tipo = TIPO_DO_PREFIXO[codigo.slice(0, 2).toUpperCase()];
  return tipo ? `/lotus-busca?tipo=${encodeURIComponent(tipo)}` : '/lotus-busca';
}
