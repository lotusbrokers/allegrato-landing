/**
 * Endereço da página do cliente: lotusbrokers.com.br/<slug>/<token>.
 *
 * O slug é "nome.sobrenome" sem acento ("Erick Ferrigatti" vira
 * "erick.ferrigatti"): legível no link do WhatsApp, mas não abre nada sozinho.
 * Quem dá acesso é o token, porque a página tem dados pessoais.
 *
 * Em colisão no tenant, sufixo curto: "erick.ferrigatti-2". O banco não conhece
 * a regra: recebe os candidatos já em ordem e grava o primeiro livre
 * (gerar_pagina_do_cliente, supabase/migrations/0007). O formato é o mesmo que
 * o CHECK de cliente_paginas.slug aceita.
 */

/** "Maria da Silva" vira "maria.silva": as partículas não são sobrenome. */
const PARTICULAS = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);

/** O mesmo padrão do CHECK do banco. */
export const FORMATO_DO_SLUG = /^[a-z0-9]+(\.[a-z0-9]+)?(-[0-9]{1,2})?$/;

/** Token no formato que o banco gera (base64url, 22 caracteres; aceita 20 a 40). */
export const FORMATO_DO_TOKEN = /^[A-Za-z0-9_-]{20,40}$/;

/**
 * Pastas do site com nome que também serviria de slug de cliente. Sem esta
 * lista, /construtoras/manduca-empreendimentos passava por página de cliente e
 * ficava sem medição e sem o aviso de cookies (08/12/2026). O teste confere a
 * lista com as pastas de app/.
 */
const PASTAS_DO_SITE = new Set(['construtoras']);

/** Páginas da Fase 3 abaixo de /<slug>/<token>. */
const SUBPAGINAS = new Set(['proposta', 'acompanhamento']);

/**
 * O endereço é de uma página de cliente? Vale para /<slug>/<token>, para as
 * páginas /proposta e /acompanhamento abaixo dele e para a rota
 * /arquivo/<tipo>. Usado para tirar dali a medição de terceiros (GA4, GTM,
 * Clarity, Meta) e o banner de cookies: o endereço carrega o token de acesso, e
 * mandá-lo a um serviço de fora daria a página pessoal a quem tem acesso ao
 * relatório.
 */
export function ehPaginaDeCliente(pathname: string): boolean {
  const partes = pathname.split('/').filter(Boolean);
  if (partes.length < 2 || PASTAS_DO_SITE.has(partes[0]) || !FORMATO_DO_SLUG.test(partes[0]) || !FORMATO_DO_TOKEN.test(partes[1])) return false;
  if (partes.length === 2) return true;
  if (partes.length === 3) return SUBPAGINAS.has(partes[2]);
  return partes.length === 4 && partes[2] === 'arquivo';
}

const parte = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 30);

/** Primeiro e último nome, sem acento; nome vazio ou ilegível vira "cliente". */
export function slugDoCliente(nome: string): string {
  const partes = nome
    .split(/\s+/)
    .map(parte)
    .filter((p) => p && !PARTICULAS.has(p));
  if (partes.length === 0) return 'cliente';
  return partes.length === 1 ? partes[0] : `${partes[0]}.${partes[partes.length - 1]}`;
}

/** O slug e as alternativas para colisão, na ordem em que o banco deve tentar. */
export function slugsCandidatos(nome: string, quantos = 20): string[] {
  const base = slugDoCliente(nome);
  return [base, ...Array.from({ length: Math.max(0, quantos - 1) }, (_, i) => `${base}-${i + 2}`)];
}
