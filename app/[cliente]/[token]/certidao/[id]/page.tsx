import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AbrirArquivo from '@/components/AbrirArquivo';
import { ClienteMoldura, COR } from '@/components/ClienteMoldura';
import { acharCertidao, certidaoLiberada } from '@/lib/cliente-fases';
import { baseDoCliente, carregarNegocio, carregarPagina, fora } from '../../carregar';

/**
 * Abre uma certidão do negócio: /<slug>/<token>/certidao/<id> (Site do
 * Cliente, pedido de 21/12/2026). Mesmo caminho dos arquivos
 * (../arquivo/[tipo]): cadastro do site, telefone conferido pela Dash e um
 * endereço que vale 1 minuto. O portal não guarda nem repassa a certidão.
 *
 * Papel errado ou certidão que a Dash não mandou dão o mesmo 404.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { ...fora, title: 'Abrir certidão | Lotus Brokers' };

type Params = { params: Promise<{ cliente: string; token: string; id: string }> };

export default async function CertidaoDoCliente({ params }: Params) {
  // O id é o UUID da certidão na Dash; um que não bate com nenhuma dá 404.
  const { cliente, token, id } = await params;
  const pagina = await carregarPagina(cliente, token);
  const negocio = pagina && (await carregarNegocio(token, pagina.papel));
  const certidao = negocio && certidaoLiberada(pagina.papel, negocio, id) ? acharCertidao(negocio, id) : null;
  if (!pagina || !certidao) notFound();

  return (
    <ClienteMoldura
      sobretitulo="Certidão da sua compra"
      titulo={certidao.nome}
      corretor={pagina.corretor}
      mensagem="Olá! Preciso de ajuda para abrir uma certidão da minha compra."
    >
      <AbrirArquivo token={token} pedido={{ certidao: id }} />
      <p style={{ margin: '28px 0 0' }}>
        <a href={`${baseDoCliente(cliente, token)}/proposta#certidoes`} style={{ color: COR.verde }}>
          ← Voltar
        </a>
      </p>
    </ClienteMoldura>
  );
}
