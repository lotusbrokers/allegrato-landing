import type { Metadata } from 'next';
import './odeon.css';
import Odeon from '@/components/Odeon';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <helmet> do fonte estático.
export const metadata: Metadata = {
  title: 'Odeon: 95 e 112 m² no Portal do Paraíso, Jundiaí | Lotus Brokers',
  description:
    'Odeon Residencial em Jundiaí/SP: apartamentos de 95,85 m² e 112,3 m² com varanda gourmet integrada, até 3 dormitórios e 14 áreas de lazer decoradas e equipadas.',
  keywords:
    'Odeon Jundiaí, apartamento Jundiaí, Portal do Paraíso II, F.A. Oliva, apartamento 3 dormitórios Jundiaí, varanda gourmet, lançamento Jundiaí',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/odeon' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Odeon Residencial, Jundiaí/SP',
    description:
      'Apartamentos de 95,85 m² e 112,3 m² com 14 áreas de lazer decoradas e equipadas. Relaxe, respire e contemple.',
    images: ['/odeon/a011.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Odeon Residencial',
  caminho: '/odeon',
  descricao:
    'Apartamentos de 95,85 e 112,3 m², com até 3 dormitórios e suíte, no Portal do Paraíso II, em Jundiaí/SP. 14 espaços de lazer.',
  foto: '/odeon/a011.jpg',
  construtora: 'F A Oliva',
  endereco: { cidade: 'Jundiaí' },
  aceitaPet: true,
  lazer: [
    'Piscina coberta com hidro', 'Piscina adulto e infantil', 'Sauna e sala de descanso',
    'Academia com pilates', 'Sala de yoga', 'Sportbar', 'Coworking', 'Churrasqueira com chopeira',
    'Salão de festas com chopeira', 'Brinquedoteca', 'Playground', 'Quadra recreativa',
    'Praça Odeon', 'Espaço Pet',
  ],
  plantas: [
    { nome: 'Suíte + dormitório + sala ampliada ou 3º dormitório', m2: 95.85 },
    { nome: 'Suíte com closet + 2 dormitórios', m2: 112.3, dormitorios: 3 },
  ],
};

export default function OdeonPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Odeon outrosLancamentos={<OutrosLancamentos slug="odeon" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
