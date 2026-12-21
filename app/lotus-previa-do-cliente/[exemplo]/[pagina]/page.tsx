import ClienteAcompanhamento from '@/components/ClienteAcompanhamento';
import ClienteProposta from '@/components/ClienteProposta';
import { EXEMPLOS, type Exemplo } from '@/lib/cliente-exemplos';
import { paginaDaProposta, paginaDoAcompanhamento } from '@/lib/cliente-fases';
import BarraDaPrevia, { type PaginaDaPrevia } from '../../BarraDaPrevia';

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(EXEMPLOS).flatMap((exemplo) => ['proposta', 'acompanhamento'].map((pagina) => ({ exemplo, pagina })));
}

export default async function PaginaDaPreviaDoCliente({ params }: { params: Promise<{ exemplo: Exemplo; pagina: PaginaDaPrevia }> }) {
  const { exemplo, pagina } = await params;
  const base = `/lotus-previa-do-cliente/${exemplo}`;
  const negocio = { ...EXEMPLOS[exemplo], portal: `${base}/arquivo/portal` };
  const cliente = { primeiroNome: 'Marina', corretor: { nome: 'Paula Andrade', foto: null }, base };
  // A prévia é gerada no build: um "hoje" fixo, perto das datas dos exemplos,
  // mostra sempre uma certidão vencida e as outras válidas.
  const proposta = paginaDaProposta('cliente', negocio, base, '2026-12-10');
  const acompanhamento = paginaDoAcompanhamento('cliente', negocio, base);
  return (
    <>
      <BarraDaPrevia exemplo={exemplo} pagina={pagina} />
      {pagina === 'proposta' && proposta.tipo === 'proposta' && <ClienteProposta {...cliente} proposta={proposta} />}
      {pagina === 'acompanhamento' && acompanhamento.tipo !== 'nao_existe' && <ClienteAcompanhamento {...cliente} acompanhamento={acompanhamento} />}
    </>
  );
}
