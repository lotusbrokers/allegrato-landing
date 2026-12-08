import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ClienteProposta from '@/components/ClienteProposta';
import { paginaDaProposta } from '@/lib/cliente-fases';
import { baseDoCliente, carregarNegocio, carregarPagina, fora } from '../carregar';

/**
 * Proposta do cliente: /<slug>/<token>/proposta (Site do Cliente, Fase 3).
 *
 * Só existe depois que a proposta é registrada no negócio da Dash. Antes
 * disso, e para convidado ou link de convite, é o mesmo 404 de um endereço
 * qualquer: nem se fica sabendo que a página existiria. A decisão é do
 * servidor (lib/cliente-fases); a página recebe só o que pode mostrar.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { ...fora, title: 'Sua proposta | Lotus Brokers' };

type Params = { params: Promise<{ cliente: string; token: string }> };

export default async function PropostaDoCliente({ params }: Params) {
  const { cliente, token } = await params;
  const pagina = await carregarPagina(cliente, token);
  if (!pagina) notFound();
  const base = baseDoCliente(cliente, token);
  const proposta = paginaDaProposta(pagina.papel, await carregarNegocio(token, pagina.papel), base);
  if (proposta.tipo === 'nao_existe') notFound();
  return <ClienteProposta primeiroNome={pagina.primeiro_nome} corretor={pagina.corretor} proposta={proposta} base={base} />;
}
