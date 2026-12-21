import type { Metadata, Viewport } from 'next';
import './brisas-do-japi.css';
import BrisasDoJapi from '@/components/BrisasDoJapi';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Next 15: themeColor vive no export `viewport`, não em `metadata`.
export const viewport: Viewport = { themeColor: '#123c47' };

// Metadata portada do <helmet> do index.html original (valores EXATOS).
export const metadata: Metadata = {
  title: 'Brisas do Japi: Minha Casa Minha Vida em Jundiaí | Lotus Brokers',
  description:
    'Brisas do Japi: studios e apartamentos de 2 dorms com varanda, lazer completo e vista da Serra do Japi no Bairro Medeiros, Jundiaí. Minha Casa Minha Vida.',
  keywords:
    'apartamento Jundiaí, Brisas do Japi, Minha Casa Minha Vida Jundiaí, apartamento Bairro Medeiros, apartamento com varanda Jundiaí, Serra do Japi, lançamento Jundiaí, studio Jundiaí',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/brisas-do-japi' },
  openGraph: {
    type: 'website',
    title: 'Brisas do Japi, Apartamentos em Jundiaí | Minha Casa Minha Vida',
    description:
      'Studios e apartamentos de 2 dorms com varanda, +17 itens de lazer e vista da Serra do Japi no Bairro Medeiros, Jundiaí.',
    images: [
      'https://www.lotusbrokers.com.br/brisas-do-japi/compartilhar.jpg',
    ],
    locale: 'pt_BR',
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Brisas do Japi',
  caminho: '/brisas-do-japi',
  descricao:
    'Studios de 34 m² e apartamentos de 2 dormitórios de 49 a 66 m², todos com varanda e vaga, no bairro Medeiros, em Jundiaí/SP. 9 torres e 920 unidades.',
  foto: '/brisas-do-japi/compartilhar.jpg',
  construtora: 'VVC Construtora',
  endereco: { cidade: 'Jundiaí' },
  unidades: 920,
  aceitaPet: true,
  lazer: [
    'Piscina Adulto com Prainha e Raia de 25m', 'Piscina Infantil', 'Quadra Recreativa',
    'Playground Infantil', '4 Quiosques com Churrasqueiras', 'Pista de Caminhada', 'Área Pet',
    'Quadra de Beach Tennis', 'Espaço Gourmet', 'Espaço para Minimercado / Conveniência',
    'Mini quadras gramadas', 'Academia', 'Salão de Festas Independente', 'Salão de Jogos',
    'Coworking', 'Bicicletários',
  ],
  plantas: [
    { nome: 'Studio', m2: 34 },
    { nome: '2 Dormitórios', m2: 49, dormitorios: 2 },
    { nome: '2 Dorms · 1 Suíte', m2: 52, dormitorios: 2 },
    { nome: '2 Dorms · 1 Suíte · maior planta', m2: 66, dormitorios: 2 },
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <BrisasDoJapi outrosLancamentos={<OutrosLancamentos slug="brisas-do-japi" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
