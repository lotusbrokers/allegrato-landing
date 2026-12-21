import type { Metadata } from 'next';
import './vivarte.css';
import Vivarte from '@/components/Vivarte';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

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

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Vivarte Grand Alamedas',
  caminho: '/vivarte',
  descricao:
    'Apartamentos de 2 e 3 dormitórios, de 65,18 e 78,35 m², na Av. Juvenal Arantes, em Jundiaí/SP, com mais de 30 itens de lazer.',
  foto: '/vivarte/a003.jpg',
  construtora: 'Grupo Diretiva',
  endereco: { rua: 'Av. Juvenal Arantes, s/n', cidade: 'Jundiaí' },
  aceitaPet: true,
  lazer: [
    'Boulevard', 'Piscina Adulto', 'Piscina Infantil', 'Deck Molhado', 'Solário', 'Quadra de Areia',
    'Quadra Gramada', 'Academia ao Ar Livre', 'CrossFit', 'Churrasqueira Gourmet', 'Fire Place',
    'Fitness', 'Salão de Festas', 'Sala de Jogos', 'Brinquedoteca', 'Playground', 'Play Baby',
    'Cine Open', 'Pet Place', 'Beach Lounge', 'Sauna', 'Descanso Sauna', 'Praça das Mães',
    'Praça dos Ipês', 'Trilha', 'Mini-horta',
  ],
  plantas: [
    { nome: '2 dormitórios', m2: 65.18, dormitorios: 2 },
    { nome: '3 dormitórios', m2: 78.35, dormitorios: 3 },
  ],
};

export default function VivartePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Vivarte outrosLancamentos={<OutrosLancamentos slug="vivarte" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
