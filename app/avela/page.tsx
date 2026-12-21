import type { Metadata } from 'next';
import './avela.css';
import Avela from '@/components/Avela';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <helmet> de avela/index.html (paridade de SEO com o estático).
export const metadata: Metadata = {
  title:
    'Avelã Vila Residencial: apartamentos em Itupeva | Lotus Brokers',
  description:
    'Avelã Vila Residencial em Itupeva/SP: apartamentos de 2 e 3 dormitórios, de 66 a 87 m², com gardens privativos e mais de 12 espaços de lazer. Agende sua visita.',
  keywords:
    'Avelã Vila Residencial, apartamento Itupeva, imóvel Itupeva SP, apartamento 2 dormitórios, apartamento 3 dormitórios, garden, lazer completo, Mac Lucer',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/avela' },
  openGraph: {
    type: 'website',
    title: 'Avelã Vila Residencial, Itupeva/SP',
    description:
      'A beleza do campo no coração da cidade. Apartamentos de 66 a 87 m² com lazer completo em Itupeva/SP.',
    images: ['https://www.lotusbrokers.com.br/avela/compartilhar.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Avelã Vila Residencial',
  caminho: '/avela',
  descricao:
    'Apartamentos de 2 e 3 dormitórios, de 66,17 e 86,70 m², com opção de garden privativo, em Itupeva/SP. 16 torres em meio ao verde.',
  foto: '/avela/compartilhar.jpg',
  construtora: 'Mac Lucer Empreendimentos, Bitencourtt & Jorge e Três Irmãos',
  endereco: { cidade: 'Itupeva' },
  aceitaPet: true,
  lazer: [
    'Piscina adulto e infantil', 'Churrasqueira', 'Salão de festas', 'Casa de campo', 'Academia',
    'Quadra recreativa', 'Playground', 'Pet place', 'Brinquedoteca', 'Praça de alongamento',
  ],
  plantas: [
    { nome: '2 Suítes', m2: 66.17, dormitorios: 2 },
    { nome: '2 Suítes + Garden', m2: 66.17, dormitorios: 2 },
    { nome: 'Suíte + 2 Dorm.', m2: 86.7, dormitorios: 3 },
    { nome: 'Suíte + 2 Dorm. + Garden', m2: 86.7, dormitorios: 3 },
  ],
};

export default function AvelaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Avela outrosLancamentos={<OutrosLancamentos slug="avela" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
