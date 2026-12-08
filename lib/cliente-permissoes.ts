/**
 * O que cada papel pode fazer e ver na página do cliente.
 *
 * O banco já é a primeira trava: cada função valida o token e o papel, e
 * `pagina_do_cliente` não manda simulação, consentimento nem o link de convite
 * para convidado. Aqui é a segunda, no portal: a API recusa a ação antes de ir
 * ao banco, e a página nunca entrega ao navegador o que o papel não vê.
 */
import type { PaginaDoCliente, Papel } from './cliente-tipos';

export type AcaoDaPagina = 'favoritar' | 'reordenar' | 'votar' | 'consentir' | 'remover' | 'evento';

const PODE: Record<Papel, ReadonlySet<AcaoDaPagina>> = {
  cliente: new Set<AcaoDaPagina>(['favoritar', 'reordenar', 'votar', 'consentir', 'remover', 'evento']),
  // Convidado vota. Evento só o do voto: o rastreamento é do cliente, que consentiu.
  convidado: new Set<AcaoDaPagina>(['votar', 'evento']),
  // Quem abriu o link de convite ainda não disse o nome: só pode entrar.
  convite: new Set<AcaoDaPagina>(),
};

export function pode(papel: Papel, acao: AcaoDaPagina): boolean {
  return PODE[papel].has(acao);
}

/** Os eventos que o convidado pode registrar. */
export const EVENTOS_DO_CONVIDADO: ReadonlySet<string> = new Set(['votou']);

/**
 * A página como o papel pode vê-la. Convidado e convite nunca recebem a
 * simulação (dado financeiro), o consentimento nem o link de convite.
 */
export function paginaParaOPapel(p: PaginaDoCliente): PaginaDoCliente {
  if (p.papel === 'cliente') return p;
  return {
    ...p,
    consentimento_em: null,
    token_convite: null,
    imoveis: p.imoveis.map((i) => ({ ...i, simulacao: null })),
  };
}
