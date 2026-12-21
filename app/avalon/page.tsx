import type { Metadata } from 'next';
import './avalon.css';
import Avalon from '@/components/Avalon';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';
// Playfair Display e Montserrat ficam no projeto (app/_fontes): o build não
// depende do Google. As variáveis alimentam --serif/--sans do avalon.css.
import { montserrat, playfair } from '@/app/_fontes/playfair-montserrat';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> do fonte estático.
export const metadata: Metadata = {
  title: 'Avalon Residencial: apartamentos em Jundiaí | Lotus Brokers',
  description:
    'Avalon Residencial, da F A Oliva, na Vila Hortolândia, Jundiaí: apartamentos de 78,5 e 108 m², 2 e 3 dorms com suíte, 19 áreas de lazer e piscina aquecida.',
  keywords:
    'Avalon Residencial, apartamento Jundiaí, Vila Hortolândia, F A Oliva, 3 dormitórios com suíte, piscina aquecida',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/avalon' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Avalon Residencial, Vila Hortolândia, Jundiaí/SP',
    description:
      'Apartamentos de 78,5 e 108 m² com suíte, 19 áreas de lazer e piscina coberta e aquecida.',
    images: ['/avalon/a001.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Avalon Residencial',
  caminho: '/avalon',
  descricao:
    'Apartamentos de 2 e 3 dormitórios, de 75,5 a 143,1 m² privativos, na Vila Hortolândia, em Jundiaí/SP. 4 torres, 216 unidades e 19 áreas de lazer.',
  foto: '/avalon/a001.jpg',
  construtora: 'F A Oliva',
  endereco: { rua: 'Rua Maria José Maia de Toledo', bairro: 'Vila Hortolândia', cidade: 'Jundiaí' },
  unidades: 216,
  aceitaPet: true,
  lazer: [
    'Salão de festas', 'Salão de jogos', 'Lounge externo', 'Churrasqueira Bar com chopeira',
    'Churrasqueira Gourmet com forno de pizza', 'Quadra recreativa', 'Lounge de entrada',
    'Piscina adulto coberta e aquecida', 'Piscina infantil coberta e aquecida',
    'Solarium descoberto', 'Playground', 'Academia', 'Brinquedoteca', 'Coworking', 'Espaço Pet',
    'Beach Tennis', 'Redário', 'Praça Avalon',
  ],
  plantas: [
    { nome: '2 dormitórios, sendo 1 suíte', m2: 75.5, dormitorios: 2 },
    { nome: '2 suítes', m2: 105, dormitorios: 2 },
    { nome: '3 suítes · Blocos 1 e 4', m2: 105, dormitorios: 3 },
    { nome: 'Garden · Blocos 2 e 3', m2: 103.8, dormitorios: 2 },
    { nome: 'Garden · Bloco 1', m2: 143.1, dormitorios: 2 },
  ],
};

export default function AvalonPage() {
  return (
    <div className={`${playfair.variable} ${montserrat.variable} avalon-root`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Avalon outrosLancamentos={<OutrosLancamentos slug="avalon" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </div>
  );
}
