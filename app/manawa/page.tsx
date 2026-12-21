import type { Metadata, Viewport } from 'next';
import './manawa.css';
import Manawa from '@/components/Manawa';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> de manawa/index.html (paridade de SEO com o estático).
export const viewport: Viewport = { themeColor: '#2c1e10' };

export const metadata: Metadata = {
  title: 'Manawa Residencial: apartamentos em Jundiaí | Lotus Brokers',
  description:
    'Manawa Residencial, em Jundiaí: apartamentos de 65,96 a 102,79 m², 2 e 3 dorms com suíte, mais de 15 itens de lazer e vagas cobertas.',
  keywords:
    'Manawa Residencial, apartamento Jundiaí, 2 dormitórios Jundiaí, 3 dormitórios suíte, lançamento Jundiaí, apartamento com lazer Jundiaí, Recanto Quarto Centenário, MacLucer',
  alternates: {
    // Era imobiliariajapi.com.br — mesmo problema do Portal dos Lagos: o
    // canonical apontava para o domínio antigo.
    canonical: 'https://www.lotusbrokers.com.br/manawa',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Manawa Residencial em Jundiaí | 2 e 3 Dormitórios com Suíte',
    description:
      '65,96 a 102,79 m², 2 e 3 dormitórios com suíte, +15 itens de lazer e vagas 100% cobertas. Obras em andamento em Jundiaí/SP.',
    images: [
      'https://www.lotusbrokers.com.br/manawa/compartilhar.jpg',
    ],
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function ManawaPage() {
  return (
    <>
      <Manawa outrosLancamentos={<OutrosLancamentos slug="manawa" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
