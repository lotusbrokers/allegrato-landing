import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import PaginaDoCliente, { type CartaoDoImovel } from '@/components/PaginaDoCliente';
import { propostaExiste } from '@/lib/cliente-fases';
import { getImoveisBusca } from '@/lib/imoveis';
import { IMAGEM_COMPARTILHAMENTO } from '@/lib/site';
import { baseDoCliente, carregarNegocio, carregarPagina as carregar, fora } from './carregar';

/**
 * Site do Cliente: a página pessoal do lead, lotusbrokers.com.br/<slug>/<token>
 * (Fase 1, plano de 16/11/2026; dados em supabase/migrations/0007).
 *
 * - Quem dá acesso é o token: o slug ("erick.ferrigatti") sozinho não abre
 *   nada. Endereço inválido dá o mesmo 404 de qualquer página que não existe,
 *   sem dizer se o cliente existe.
 * - Dado pessoal: fora do Google (noindex), sem cache entre visitantes e sem
 *   mandar o endereço com o token para outros sites (referrer no-referrer).
 * - Esta rota fica na raiz e pega qualquer endereço de dois níveis que nenhuma
 *   outra rota pegou. As landings vêm antes (rewrites de next.config e pastas
 *   próprias), e o que não tem slug e token no formato vira 404, como antes.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ cliente: string; token: string }> };

/** Os imóveis publicados, por código. A mesma leitura pública (e em cache) da busca. */
const imoveisPorCodigo = cache(async () => {
  const todos = await getImoveisBusca().catch((e) => {
    console.error('[site-do-cliente] imóveis indisponíveis:', e);
    return [];
  });
  return new Map(todos.map((i) => [i.codigo.toUpperCase(), i]));
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { cliente, token } = await params;
  const pagina = await carregar(cliente, token);
  if (!pagina) return { ...fora, title: 'Página não encontrada | Lotus Brokers' };

  // Prévia do WhatsApp: a foto do imóvel principal (o 1º da lista do cliente,
  // senão o 1º da seleção), o preço e "Veja minha seleção". A foto vai como
  // está no servidor de fotos (JPEG de ~150 KB): uma imagem gerada passava de
  // 800 KB, e o WhatsApp costuma não mostrar prévia acima de ~300 KB. Só o
  // primeiro nome do cliente: a prévia aparece para quem ele escolheu.
  const codigo = (pagina.favoritos[0] ?? pagina.imoveis[0]?.codigo)?.toUpperCase();
  const principal = codigo ? (await imoveisPorCodigo()).get(codigo) : undefined;
  const resumo = principal ? [principal.price, `${principal.type} em ${principal.neighborhood}, ${principal.city}`].filter(Boolean).join(' · ') : '';
  return {
    ...fora,
    title: `A seleção de imóveis de ${pagina.primeiro_nome} | Lotus Brokers`,
    description: 'Veja minha seleção de imóveis na Lotus Brokers.',
    openGraph: {
      siteName: 'Lotus Brokers',
      type: 'website',
      locale: 'pt_BR',
      title: 'Veja minha seleção de imóveis',
      description: resumo || 'Imóveis escolhidos com a Lotus Brokers, em Jundiaí e Itupeva.',
      images: [principal?.img || IMAGEM_COMPARTILHAMENTO],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function PaginaDoClienteRota({ params, searchParams }: Params & { searchParams: Promise<{ previa?: string }> }) {
  const { cliente, token } = await params;
  const { previa } = await searchParams;
  const pagina = await carregar(cliente, token);
  if (!pagina) notFound();

  // Os dados de cada imóvel saem da mesma leitura pública da busca. Imóvel que
  // saiu do ar some do cartão, e o resto da página continua.
  const porCodigo = await imoveisPorCodigo();
  const cartoes: CartaoDoImovel[] = pagina.imoveis.flatMap((i) => {
    const im = porCodigo.get(i.codigo.toUpperCase());
    if (!im) return [];
    return [{
      ...i,
      tipo: im.type,
      preco: im.price,
      quartos: im.beds,
      area: im.area,
      bairro: im.neighborhood,
      cidade: im.city,
      foto: im.img || null,
    }];
  });

  // Fase 3: com proposta registrada no Jurídico, a Seleção leva até ela. Só o
  // cliente: para os outros papéis o negócio nem é lido.
  const negocio = await carregarNegocio(token, pagina.papel);
  const linkDaProposta = propostaExiste(negocio) ? `${baseDoCliente(cliente, token)}/proposta` : null;

  return (
    <PaginaDoCliente
      pagina={pagina}
      token={token}
      cartoes={cartoes}
      linkDaProposta={linkDaProposta}
      previa={previa === '1' && pagina.papel === 'cliente'}
    />
  );
}
