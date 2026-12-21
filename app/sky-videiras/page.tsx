import type { Metadata } from 'next';
import './sky-videiras.css';
import SkyVideiras from '@/components/SkyVideiras';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
// Mesmo par de fontes do fonte estático, guardado no projeto (app/_fontes):
// o build não depende do Google.
import { montserrat, playfair } from '@/app/_fontes/playfair-montserrat';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> do fonte estático.
export const metadata: Metadata = {
  title: 'SKY Videiras: apartamentos com suíte em Jundiaí | Lotus Brokers',
  description:
    'SKY Videiras, no Jd. Quintas das Videiras, Jundiaí: apartamentos de 2 e 3 dorms com suíte, de 56,96 a 83,31 m², e rooftop com vista para a Serra do Japi.',
  keywords:
    'SKY Videiras, apartamento Jundiaí, Quintas das Videiras, SEBEL, rooftop, Serra do Japi, 3 dormitórios com suíte',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/sky-videiras' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'SKY Videiras, Jd. Quintas das Videiras, Jundiaí/SP',
    description:
      'De 56,96 a 83,31 m², 2 e 3 dormitórios com suíte e lazer no rooftop com vista para a Serra do Japi.',
    images: ['/sky-videiras/a001.jpg'],
  },
};

export default function SkyVideirasPage() {
  return (
    <div className={`${playfair.variable} ${montserrat.variable} sky-root`}>
      <SkyVideiras outrosLancamentos={<OutrosLancamentos slug="sky-videiras" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </div>
  );
}
