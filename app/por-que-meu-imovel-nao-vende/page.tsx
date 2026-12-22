import type { Metadata } from 'next';
import { playfair } from '@/app/_fontes/playfair';
import ImovelNaoVende from '@/components/ImovelNaoVende';
import { IMAGEM_COMPARTILHAMENTO } from '@/lib/site';

const URL_DA_PAGINA = 'https://www.lotusbrokers.com.br/por-que-meu-imovel-nao-vende';
const TITULO = 'Por que meu imóvel não vende?';
const DESCRICAO =
  'Descubra os erros que deixam um imóvel encalhado e converse com a Lia, assistente da Lotus Brokers, para um diagnóstico gratuito.';

export const metadata: Metadata = {
  title: `${TITULO} | Lotus Brokers`,
  description: DESCRICAO,
  alternates: { canonical: URL_DA_PAGINA },
  openGraph: {
    siteName: 'Lotus Brokers',
    type: 'website',
    url: URL_DA_PAGINA,
    title: TITULO,
    description: DESCRICAO,
    images: [IMAGEM_COMPARTILHAMENTO],
  },
  twitter: { card: 'summary_large_image' },
};

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://www.lotusbrokers.com.br/' },
    { '@type': 'ListItem', position: 2, name: TITULO, item: URL_DA_PAGINA },
  ],
};

export default function PorQueMeuImovelNaoVendePage() {
  return (
    <div className={playfair.variable}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <ImovelNaoVende />
    </div>
  );
}
