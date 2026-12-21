import type { Metadata, Viewport } from 'next';
import Vigore from '@/components/Vigore';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import './vigore.css';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// theme-color do <head> do estático (Next 15: vai no export viewport, não em metadata).
export const viewport: Viewport = {
};

// Metadata portada do <helmet> do fonte estático (vigore/index.html).
// canonical/og:url seguem o padrão das demais rotas (domínio lotusbrokers.com.br).
export const metadata: Metadata = {
  title:
    'Residencial Vigóre: apartamentos no Colônia | Lotus Brokers',
  description:
    'Residencial Vigóre, no Colônia, Jundiaí: apartamentos de 2 dorms, de 53 a 54 m², em 3 torres. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  keywords: [
    'Residencial Vigóre',
    'apartamento Jundiaí',
    'bairro Colônia',
    'apartamento 2 dormitórios',
    'lançamento Jundiaí',
    'Santa Angela',
    'lazer completo',
    'Avenida Nami Azém',
  ],
  alternates: { canonical: 'https://www.lotusbrokers.com.br/vigore' },
  openGraph: {
    type: 'website',
    url: 'https://www.lotusbrokers.com.br/vigore',
    locale: 'pt_BR',
    title: 'Residencial Vigóre, no Colônia, Jundiaí | Lotus Brokers',
    description:
      'Apartamentos de 53 a 54 m² com lazer completo no bairro Colônia. 3 torres, 280 unidades. Atendimento pela Imobiliária Lotus Brokers.',
    images: ['https://www.lotusbrokers.com.br/vigore/compartilhar.jpg'],
  },
  twitter: { card: 'summary_large_image' },
};

// JSON-LD ApartmentComplex portado EXATO do <helmet> do estático.
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ApartmentComplex',
  name: 'Residencial Vigóre',
  url: '',
  description:
    'Apartamentos de 53 a 54 m², 2 dormitórios e lazer completo no bairro Colônia, em Jundiaí/SP. 3 torres e 280 unidades.',
  numberOfAccommodationUnits: 280,
  petsAllowed: true,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Avenida Nami Azém, 1093 - Bairro Colônia',
    addressLocality: 'Jundiaí',
    addressRegion: 'SP',
    postalCode: '13218-000',
    addressCountry: 'BR',
  },
  amenityFeature: [
    { '@type': 'LocationFeatureSpecification', name: 'Piscina adulto e infantil', value: true },
    {
      '@type': 'LocationFeatureSpecification',
      name: 'Salão de festas com espaço gourmet',
      value: true,
    },
    { '@type': 'LocationFeatureSpecification', name: 'Quadra recreativa', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Espaço fitness', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Espaço pet', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Playground', value: true },
  ],
  // O mesmo valor que a página mostra (components/Vigore.tsx).
  makesOffer: {
    '@type': 'Offer',
    priceCurrency: 'BRL',
    price: '401488.64',
    description: 'Apartamento Torre B, 53 m², sem vaga. Tabela dezembro/2026.',
    seller: { '@type': 'Organization', name: 'Construtora Santa Angela' },
    // Quem oferece e atende é a Lotus; a construtora segue como vendedora do imóvel.
    offeredBy: {
      '@type': 'RealEstateAgent',
      name: 'Imobiliária Lotus Brokers',
      url: 'https://www.lotusbrokers.com.br',
    },
  },
};

export default function VigorePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Vigore outrosLancamentos={<OutrosLancamentos slug="vigore" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
