import type { Metadata, Viewport } from 'next';
import './brisas-do-japi.css';
import BrisasDoJapi from '@/components/BrisasDoJapi';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Next 15: themeColor vive no export `viewport`, não em `metadata`.
export const viewport: Viewport = { themeColor: '#123c47' };

// Metadata portada do <helmet> do index.html original (valores EXATOS).
export const metadata: Metadata = {
  title: 'Brisas do Japi: Minha Casa Minha Vida em Jundiaí | Lotus Brokers',
  description:
    'Brisas do Japi: studios e apartamentos de 2 dorms com varanda, lazer completo e vista da Serra do Japi no Bairro Medeiros, Jundiaí. Minha Casa Minha Vida.',
  keywords:
    'apartamento Jundiaí, Brisas do Japi, Minha Casa Minha Vida Jundiaí, apartamento Bairro Medeiros, apartamento com varanda Jundiaí, Serra do Japi, lançamento Jundiaí, studio Jundiaí',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/brisas-do-japi' },
  openGraph: {
    type: 'website',
    title: 'Brisas do Japi, Apartamentos em Jundiaí | Minha Casa Minha Vida',
    description:
      'Studios e apartamentos de 2 dorms com varanda, +17 itens de lazer e vista da Serra do Japi no Bairro Medeiros, Jundiaí.',
    images: [
      'https://www.lotusbrokers.com.br/brisas-do-japi/compartilhar.jpg',
    ],
    locale: 'pt_BR',
  },
};

export default function Page() {
  return (
    <>
      <BrisasDoJapi outrosLancamentos={<OutrosLancamentos slug="brisas-do-japi" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
