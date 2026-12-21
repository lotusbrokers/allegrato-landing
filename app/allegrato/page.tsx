import type { Metadata } from 'next';
import './allegrato.css';
import Allegrato from '@/components/Allegrato';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> do fonte estático.
export const metadata: Metadata = {
  title: 'Allegrato Residencial: apartamentos no Medeiros | Lotus Brokers',
  description:
    'Allegrato Residencial, no Medeiros, Jundiaí: lazer entregue decorado e Minha Casa Minha Vida. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  keywords:
    'Allegrato Residencial, apartamento Medeiros, Jundiaí, Minha Casa Minha Vida, MCMV, Santa Angela, lançamento Jundiaí',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/allegrato' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Allegrato Residencial, Medeiros, Jundiaí | Lotus Brokers',
    description:
      'Lançamento Minha Casa Minha Vida no Medeiros: lazer entregue decorado e condomínio econômico.',
    images: ['/allegrato/a012.jpg'],
  },
};

export default function AllegratoPage() {
  return (
    <>
      <Allegrato outrosLancamentos={<OutrosLancamentos slug="allegrato" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
