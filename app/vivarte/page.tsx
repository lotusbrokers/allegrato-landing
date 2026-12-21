import type { Metadata } from 'next';
import './vivarte.css';
import Vivarte from '@/components/Vivarte';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <helmet> de vivarte/index.html (paridade de SEO com o estático).
export const metadata: Metadata = {
  title: 'Vivarte Grand Alamedas: apartamentos em Jundiaí | Lotus Brokers',
  description:
    'Vivarte Grand Alamedas, do Grupo Diretiva: apartamentos de 2 e 3 dormitórios em Jundiaí, com vista para a Serra do Japi, ampla varanda e +30 itens de lazer.',
  keywords:
    'apartamento à venda Jundiaí, lançamento Jundiaí, Vivarte Grand Alamedas, apartamento 2 e 3 dormitórios Jundiaí, Serra do Japi, minha casa minha vida Jundiaí, Grupo Diretiva, apartamento com lazer Jundiaí',
  // Canonical na própria página desde 02/10/2026. Antes apontava para o site da
  // construtora, e o Google tratava esta página como cópia daquela: ela não
  // aparecia como página da Lotus. Decisão da Lotus: todas as landings no Google.
  alternates: { canonical: 'https://www.lotusbrokers.com.br/vivarte' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Vivarte Grand Alamedas | Viver cercado pelo verde da Serra do Japi',
    description:
      'Apartamentos de 2 e 3 dormitórios em Jundiaí, com ampla varanda e mais de 30 espaços de lazer. Agende sua visita.',
    images: ['/vivarte/a003.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function VivartePage() {
  return (
    <>
      <Vivarte outrosLancamentos={<OutrosLancamentos slug="vivarte" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
