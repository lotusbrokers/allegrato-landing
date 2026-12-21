import type { Metadata } from 'next';
import './best-view-residence.css';
import BestViewResidence from '@/components/BestViewResidence';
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
  title: 'Best View Residence: apartamentos no Swiss Park | Lotus Brokers',
  description:
    'Best View Residence no Swiss Park, Campinas: apartamentos de 2 e 3 dorms com suíte, de 62 a 78 m² e opções Garden, 2 vagas cobertas e 22 itens de lazer.',
  keywords:
    'Best View Residence, Swiss Park, apartamento Campinas, 2 dormitórios com suíte, 3 dormitórios, garden, F A Oliva',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/best-view-residence' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Best View Residence, Swiss Park, Campinas/SP',
    description:
      'Permita-se novos horizontes. Apartamentos de 62 a 78 m² com suíte, 2 vagas cobertas e lazer completo.',
    images: ['/best-view-residence/a012.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Best View Residence',
  caminho: '/best-view-residence',
  descricao:
    'Apartamentos de 2 e 3 dormitórios com suíte, de 62 a 78 m², e unidades garden, no Swiss Park, em Campinas/SP. 4 torres, 208 unidades e 22 itens de lazer.',
  foto: '/best-view-residence/a012.jpg',
  construtora: 'F A Oliva e Urbitec Construções',
  endereco: {
    rua: 'Av. Dermival Bernardes Siqueira, 3813',
    bairro: 'Swiss Park',
    cidade: 'Campinas',
  },
  unidades: 208,
  aceitaPet: true,
  lazer: [
    'Piscinas com prainha e solarium', 'Piscina infantil', 'Academia', 'Salão de festas',
    'Churrasqueira bar com chopeira', 'Churrasqueira gourmet c/ forno', 'Deck churrasqueiras',
    'Boulevard central', 'Pergolado e espelho d’água', 'Coworking', 'Playground',
    'Quadra recreativa', 'Brinquedoteca', 'Espaço pet', 'Lavanderia', 'Gazebos', 'Horta dos aromas',
    'Praça linear',
  ],
  plantas: [
    { nome: '2 dorms. · 62 m²', m2: 62.25, dormitorios: 2 },
    { nome: '2 dorms. · 66 m²', m2: 66.25, dormitorios: 2 },
    { nome: '3 dorms. · 78 m²', m2: 78.15, dormitorios: 3 },
    { nome: '1 dorm. Garden', m2: 46.75, dormitorios: 1 },
  ],
};

export default function BestViewResidencePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <BestViewResidence outrosLancamentos={<OutrosLancamentos slug="best-view-residence" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
