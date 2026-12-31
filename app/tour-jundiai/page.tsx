import type { Metadata } from 'next';
import TourJundiai from '@/components/TourJundiai';

const SITE = 'https://www.lotusbrokers.com.br';
const URL_DA_PAGINA = `${SITE}/tour-jundiai`;
const TITULO = 'Morar em Jundiaí: um tour para quem vem de São Paulo';
const DESCRICAO =
  'Como é morar em Jundiaí: distância de São Paulo, saúde, escolas, lazer e os bairros para cada fase da família. Um tour com a Lotus Brokers.';
const IMAGEM = {
  url: `${SITE}/tour-jundiai/compartilhar.jpg`,
  width: 1200,
  height: 630,
  alt: 'Vista aérea de Jundiaí, com a rodovia em primeiro plano',
};

export const metadata: Metadata = {
  title: `${TITULO} | Lotus`,
  description: DESCRICAO,
  alternates: { canonical: URL_DA_PAGINA },
  openGraph: {
    siteName: 'Lotus Brokers',
    type: 'article',
    url: URL_DA_PAGINA,
    title: TITULO,
    description: DESCRICAO,
    images: [IMAGEM],
  },
  twitter: { card: 'summary_large_image' },
};

const lotus = { '@type': 'Organization', name: 'Lotus Brokers', url: SITE };

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: TITULO,
    description: DESCRICAO,
    image: IMAGEM.url,
    datePublished: '2026-12-31',
    inLanguage: 'pt-BR',
    author: lotus,
    publisher: lotus,
    mainEntityOfPage: URL_DA_PAGINA,
    about: { '@type': 'City', name: 'Jundiaí', containedInPlace: { '@type': 'State', name: 'São Paulo' } },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Bairros', item: `${SITE}/lotus-bairro` },
      { '@type': 'ListItem', position: 3, name: 'Tour Jundiaí', item: URL_DA_PAGINA },
    ],
  },
];

export default function TourJundiaiPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TourJundiai />
    </>
  );
}
