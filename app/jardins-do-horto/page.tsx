import type { Metadata } from 'next';
import JardinsDoHorto from '@/components/JardinsDoHorto';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import './jardins-do-horto.css';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head>/<helmet> de jardins-do-horto/index.html (paridade de SEO).
export const metadata: Metadata = {
  title:
    'Jardins do Horto: apartamentos no Horto Florestal | Lotus Brokers',
  description:
    'Jardins do Horto, no Horto Florestal: apartamentos de 72 e 95 m² ao lado do Maxi Shopping. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  keywords:
    'apartamento Horto Florestal, apartamento Jundiaí, Jardins do Horto, apartamento 2 dormitórios Jundiaí, apartamento 3 dormitórios Jundiaí, lançamento Jundiaí, Santa Angela Construtora',
  // Sem canonical próprio a página herdava o da home (app/layout.tsx) e o Google
  // podia tratá-la como cópia da home.
  alternates: { canonical: 'https://www.lotusbrokers.com.br/jardins-do-horto' },
  openGraph: {
    type: 'website',
    url: 'https://www.lotusbrokers.com.br/jardins-do-horto',
    title: 'Jardins do Horto, Horto Florestal, Jundiaí | Lotus Brokers',
    description:
      'Apartamentos de 72m² e 95m² com lazer completo no coração do Horto Florestal, Jundiaí. Atendimento pela Imobiliária Lotus Brokers.',
    images: ['https://www.lotusbrokers.com.br/jardins-do-horto/compartilhar.jpg'],
  },
};

// JSON-LD portado do estático (Residence).
const residenceLd = {
  '@context': 'https://schema.org',
  '@type': 'Residence',
  name: 'Jardins do Horto',
  description:
    'Apartamentos de 72m² e 95m², 2 e 3 dormitórios, no Horto Florestal, Jundiaí/SP. Lazer completo. Realização Santa Angela Construtora; atendimento pela Imobiliária Lotus Brokers.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Rua Irineu de Toledo, 225',
    addressLocality: 'Jundiaí',
    addressRegion: 'SP',
    addressCountry: 'BR',
  },
  numberOfRooms: '2-3',
  floorSize: [
    { '@type': 'QuantitativeValue', value: 72, unitCode: 'MTK' },
    { '@type': 'QuantitativeValue', value: 95, unitCode: 'MTK' },
  ],
};

export default function JardinsDoHortoPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(residenceLd) }}
      />
      <JardinsDoHorto outrosLancamentos={<OutrosLancamentos slug="jardins-do-horto" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
