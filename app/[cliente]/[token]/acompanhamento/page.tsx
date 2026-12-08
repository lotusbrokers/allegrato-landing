import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ClienteAcompanhamento from '@/components/ClienteAcompanhamento';
import { paginaDoAcompanhamento } from '@/lib/cliente-fases';
import { baseDoCliente, carregarNegocio, carregarPagina, fora } from '../carregar';

/**
 * Acompanhamento da compra: /<slug>/<token>/acompanhamento (Site do Cliente,
 * Fase 3).
 *
 * Sem proposta no negócio, ou para convidado e link de convite: 404, como um
 * endereço qualquer. Com proposta ainda não assinada: só o aviso "começa assim
 * que a proposta for assinada", sem nenhum dado do acompanhamento na resposta.
 * Assinada: as etapas do Jurídico, a partir de "Proposta aceita".
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { ...fora, title: 'Acompanhamento da compra | Lotus Brokers' };

type Params = { params: Promise<{ cliente: string; token: string }> };

export default async function AcompanhamentoDoCliente({ params }: Params) {
  const { cliente, token } = await params;
  const pagina = await carregarPagina(cliente, token);
  if (!pagina) notFound();
  const base = baseDoCliente(cliente, token);
  const acompanhamento = paginaDoAcompanhamento(pagina.papel, await carregarNegocio(token, pagina.papel), base);
  if (acompanhamento.tipo === 'nao_existe') notFound();
  return <ClienteAcompanhamento primeiroNome={pagina.primeiro_nome} corretor={pagina.corretor} acompanhamento={acompanhamento} base={base} />;
}
