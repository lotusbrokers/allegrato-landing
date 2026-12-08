import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AbrirArquivo from '@/components/AbrirArquivo';
import { ClienteMoldura, COR } from '@/components/ClienteMoldura';
import { arquivoDaProposta, arquivoLiberado, tituloDoArquivo } from '@/lib/cliente-fases';
import { baseDoCliente, carregarNegocio, carregarPagina, fora } from '../../carregar';

/**
 * Abre um arquivo do negócio: /<slug>/<token>/arquivo/<tipo> (Site do Cliente,
 * Fase 3). Tipos: proposta, proposta-assinada, minuta, contrato, matricula.
 *
 * O link da página, que circula pelo WhatsApp, não basta: o cliente entra no
 * cadastro do site e digita o telefone, que a Dash confere antes de dar um
 * endereço de vida curta. O portal não guarda nem repassa o arquivo.
 *
 * Papel errado, fase fechada ou arquivo que não existe dão o mesmo 404, sem
 * dizer qual foi.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { ...fora, title: 'Abrir arquivo | Lotus Brokers' };

type Params = { params: Promise<{ cliente: string; token: string; tipo: string }> };

export default async function ArquivoDoCliente({ params }: Params) {
  const { cliente, token, tipo } = await params;
  const pagina = await carregarPagina(cliente, token);
  const negocio = pagina && (await carregarNegocio(token, pagina.papel));
  if (!pagina || !negocio || !arquivoLiberado(pagina.papel, negocio, tipo)) notFound();

  return (
    <ClienteMoldura
      sobretitulo="Arquivo da sua compra"
      titulo={tituloDoArquivo(negocio, tipo)}
      corretor={pagina.corretor}
      mensagem="Olá! Preciso de ajuda para abrir um arquivo da minha compra."
    >
      <AbrirArquivo token={token} arquivo={tipo} />
      <p style={{ margin: '28px 0 0' }}>
        <a href={`${baseDoCliente(cliente, token)}/${arquivoDaProposta(tipo) ? 'proposta' : 'acompanhamento'}`} style={{ color: COR.verde }}>
          ← Voltar
        </a>
      </p>
    </ClienteMoldura>
  );
}
