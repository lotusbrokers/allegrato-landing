import type { Metadata } from 'next';
import './resort-prime.css';
import ResortPrime from '@/components/ResortPrime';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> de resort-prime/index.html (paridade de SEO com o estático).
export const metadata: Metadata = {
  title:
    'Resort Prime Santa Angela: apartamento em Jundiaí | Lotus Brokers',
  description:
    'Resort Prime Santa Angela: 4 torres, apartamentos de 68 a 112 m² e lazer de resort. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/resort-prime' },
  openGraph: {
    type: 'website',
    title: 'Resort Prime Santa Angela, Jundiaí | Lotus Brokers',
    description:
      'Resort Prime Santa Angela: 4 torres, apartamentos de 68 a 112 m² e lazer de resort. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
    images: ['https://www.lotusbrokers.com.br/resort-prime/compartilhar.jpg'],
  },
};

export default function ResortPrimePage() {
  return (
    <>
      <ResortPrime outrosLancamentos={<OutrosLancamentos slug="resort-prime" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
