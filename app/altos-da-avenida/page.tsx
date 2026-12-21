import type { Metadata } from 'next';
import AltosDaAvenida from '@/components/AltosDaAvenida';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import './altos-da-avenida.css';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head>/<helmet> de altos-da-avenida/index.html (paridade de SEO).
export const metadata: Metadata = {
  title:
    'Altos da Avenida: apartamentos no Jardim do Lago | Lotus Brokers',
  description:
    'Altos da Avenida, no Jardim do Lago, Jundiaí: apartamentos de 58 a 105 m², com 2 ou 3 dorms. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  keywords:
    'Altos da Avenida, apartamento Jundiaí, lançamento Jundiaí, Jardim do Lago, Avenida Samuel Martins, apartamento 2 dormitórios Jundiaí, apartamento 3 dormitórios, Santa Angela',
  // Sem canonical próprio a página herdava o da home (app/layout.tsx) e o Google
  // podia tratá-la como cópia da home.
  alternates: { canonical: 'https://www.lotusbrokers.com.br/altos-da-avenida' },
  openGraph: {
    type: 'website',
    url: 'https://www.lotusbrokers.com.br/altos-da-avenida',
    locale: 'pt_BR',
    title: 'Altos da Avenida, Jardim do Lago, Jundiaí | Lotus Brokers',
    description:
      'Apartamentos de 58 a 105m² com lazer completo no Jardim do Lago, Jundiaí. Fale com a Imobiliária Lotus Brokers.',
    images: ['https://www.lotusbrokers.com.br/altos-da-avenida/compartilhar.jpg'],
  },
};

// JSON-LD Residence, portado literal do <script type="application/ld+json"> do estático.
const residenceLd = {
  '@context': 'https://schema.org',
  '@type': 'Residence',
  name: 'Altos da Avenida',
  description:
    'Apartamentos de 58, 68, 96 e 105m² com 2 ou 3 dormitórios e opção de suíte, no Jardim do Lago, Jundiaí/SP. Lazer completo, a 10 minutos da Rodovia Anhanguera.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Avenida Samuel Martins',
    addressLocality: 'Jundiaí',
    addressRegion: 'SP',
    addressCountry: 'BR',
  },
  amenityFeature: [
    { '@type': 'LocationFeatureSpecification', name: 'Piscina adulto e infantil', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Academia', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Salão de festas', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Coworking', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Espaço pet', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Playground', value: true },
  ],
};

export default function AltosDaAvenidaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(residenceLd) }}
      />
      <AltosDaAvenida outrosLancamentos={<OutrosLancamentos slug="altos-da-avenida" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
