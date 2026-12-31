import type { Metadata } from 'next';
import LinksUteis from '@/components/LinksUteis';
import { getLancamentosList, isListItemApresentavel } from '@/lib/lancamentos';
import { lancamentosNosLinks } from '@/lib/links-uteis';
import { IMAGEM_COMPARTILHAMENTO } from '@/lib/site';

// ISR: a lista de lançamentos acompanha a vitrine, como em /lotus-lancamentos.
export const revalidate = 3600;

// Fora do sitemap (lib/sitemap-rotas): é o link da bio, e nenhuma página do
// site aponta para ela. O Google pode indexar se a encontrar.
const URL_DA_PAGINA = 'https://www.lotusbrokers.com.br/links-uteis';
const descricao =
  'Os links oficiais da Lotus Brokers: imóveis prontos e lançamentos em Jundiaí e Itupeva, avaliação do seu imóvel, WhatsApp da Lia e redes sociais.';

export const metadata: Metadata = {
  title: 'Links úteis da Lotus Brokers: imóveis, WhatsApp e redes',
  description: descricao,
  alternates: { canonical: URL_DA_PAGINA },
  openGraph: {
    siteName: 'Lotus Brokers',
    type: 'website',
    url: URL_DA_PAGINA,
    title: 'Links úteis da Lotus Brokers',
    description: descricao,
    images: [IMAGEM_COMPARTILHAMENTO],
  },
  twitter: { card: 'summary_large_image' },
};

export default async function LinksUteisPage() {
  const vitrine = await getLancamentosList();
  return <LinksUteis lancamentos={lancamentosNosLinks(vitrine.filter(isListItemApresentavel))} />;
}
