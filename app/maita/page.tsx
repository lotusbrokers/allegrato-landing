import type { Metadata } from 'next';
import './maita.css';
import Maita from '@/components/Maita';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> do fonte estático. O canonical aponta para o domínio
// do portal (o original apontava para japilancamentos.com.br).
export const metadata: Metadata = {
  title: 'Maitá Residencial: apartamentos em Jundiaí | Lotus Brokers',
  description:
    'Maitá Residencial em Jundiaí/SP: apartamentos de 2 e 3 dormitórios com suíte, 63 a 80 m², lazer completo e conexão com a natureza. Obras iniciadas.',
  keywords:
    'Maitá Residencial, apartamento Jundiaí, lançamento Jundiaí, apartamento 2 dormitórios, apartamento 3 dormitórios, Mac Lucer, Vila Marlene',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/maita' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Maitá Residencial Jundiaí | 2 e 3 Dormitórios com Lazer Completo',
    description:
      'Apartamentos de 63 a 80 m² em Jundiaí, conectados com a natureza. Lazer completo, obras iniciadas.',
    images: ['/maita/a007.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Maitá Residencial',
  caminho: '/maita',
  descricao:
    'Apartamentos de 2 e 3 dormitórios, de 63 a 80 m² privativos, na Vila Marlene, em Jundiaí/SP. 2 torres e 194 unidades.',
  foto: '/maita/a007.jpg',
  construtora: 'Mac Lucer',
  endereco: { cidade: 'Jundiaí' },
  unidades: 194,
  aceitaPet: true,
  lazer: [
    'Piscina adulto e infantil', 'Espaço gourmet com piscina', 'Salão de festas', 'Churrasqueira',
    'Academia', 'Quadra recreativa', 'Playground', 'Brinquedoteca', 'Coworking', 'Escada fitness',
    'Bicicletário com oficina', 'Espaço pet com higienização', 'Lavanderia coletiva', 'Mini market',
  ],
  plantas: [
    { nome: '2 Dormitórios · 1 Suíte · Torre A', m2: 63.45, dormitorios: 2 },
    { nome: '2 Dormitórios · 2 Suítes · Torre A', m2: 65.52, dormitorios: 2 },
    { nome: '2 Dormitórios · 1 Suíte · Torre B', m2: 67.12, dormitorios: 2 },
    { nome: '3 Dormitórios · 1 Suíte · Torre B', m2: 80.87, dormitorios: 3 },
  ],
};

export default function MaitaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Maita outrosLancamentos={<OutrosLancamentos slug="maita" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
