import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LANDINGS_HTML } from '@/lib/landings';
import { blocoOutrosLancamentos } from '@/lib/bloco-outros-lancamentos';
import { comJsonLdDaImobiliaria } from '@/lib/json-ld-imobiliaria';
import { comBlocoAntesDoRodape } from '@/lib/outros-lancamentos';

/**
 * As landings de HTML estático (public/<slug>/index.html) com o bloco "Outros
 * lançamentos" antes do rodapé e o JSON-LD da imobiliária no <head>.
 *
 * Até 15/12/2026 o rewrite de next.config.mjs entregava o arquivo direto. Para
 * o bloco sair no HTML que o Google lê, igual ao das landings em React, a
 * página passa por aqui: o mesmo arquivo, com o bloco montado da vitrine.
 * Refeita a cada hora, como a listagem de lançamentos.
 *
 * O visitante nunca vê este endereço: o rewrite mantém /<slug>, e quem chegar
 * por /landing-estatica/<slug> é mandado para /<slug> (redirects de
 * next.config.mjs).
 */
export const dynamic = 'force-static';
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return LANDINGS_HTML.map((slug) => ({ slug }));
}

export async function GET(_requisicao: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // dynamicParams já recusa o que não está na lista; conferir de novo aqui
  // garante que nenhum caminho montado com o parâmetro sai de public/.
  if (!(LANDINGS_HTML as readonly string[]).includes(slug)) return new Response('Não encontrada', { status: 404 });
  const html = await readFile(join(process.cwd(), 'public', slug, 'index.html'), 'utf8');
  const bloco = await blocoOutrosLancamentos(slug);
  return new Response(comJsonLdDaImobiliaria(comBlocoAntesDoRodape(html, bloco)), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
