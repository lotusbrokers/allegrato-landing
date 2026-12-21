import { blocoOutrosLancamentos } from '@/lib/bloco-outros-lancamentos';

/**
 * Bloco "Outros lançamentos" das landings em React (lib/outros-lancamentos.ts).
 *
 * Componente de servidor: os links saem no HTML da página, que é o que o
 * Google lê primeiro. A page.tsx passa este elemento para o componente da
 * landing na prop `outrosLancamentos`, e o componente o põe logo antes do
 * <footer> dele. A marcação é a mesma das landings de HTML estático, por isso
 * vem pronta em texto.
 */
export default async function OutrosLancamentos({ slug }: { slug: string }) {
  const html = await blocoOutrosLancamentos(slug);
  return html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
