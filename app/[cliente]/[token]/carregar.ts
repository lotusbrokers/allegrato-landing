/**
 * Leitura comum às rotas do Site do Cliente: a Seleção (page.tsx), a Proposta,
 * o Acompanhamento e a rota que abre os arquivos. Só servidor.
 *
 * Quem dá acesso é o token: endereço fora do formato, token de outra página ou
 * slug trocado dão o mesmo null (e a rota, o mesmo 404 de qualquer página que
 * não existe), sem dizer se o cliente existe.
 */
import { cache } from 'react';
import { bancoDoCliente, FORMATO_DO_TOKEN } from '@/lib/cliente-banco';
import { paginaParaOPapel } from '@/lib/cliente-permissoes';
import { FORMATO_DO_SLUG } from '@/lib/cliente-slug';
import type { Papel } from '@/lib/cliente-tipos';

/** A página do cliente, já filtrada pelo papel. Uma ida ao banco por requisição. */
export const carregarPagina = cache(async (cliente: string, token: string) => {
  if (!FORMATO_DO_SLUG.test(cliente) || !FORMATO_DO_TOKEN.test(token)) return null;
  const pagina = await bancoDoCliente().pagina(token);
  if (!pagina || pagina.slug !== cliente) return null;
  return paginaParaOPapel(pagina);
});

/** O negócio do Jurídico. Convidado e link de convite nem perguntam ao banco. */
export const carregarNegocio = cache(async (token: string, papel: Papel) =>
  papel === 'cliente' ? bancoDoCliente().negocio(token) : null,
);

/** Dado pessoal: fora do Google e sem mandar o endereço com o token a outros sites. */
export const fora = { robots: { index: false, follow: false }, referrer: 'no-referrer' } as const;

/** /<slug>/<token>, a base dos links entre as páginas do cliente. */
export const baseDoCliente = (cliente: string, token: string) => `/${cliente}/${token}`;
