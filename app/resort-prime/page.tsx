import type { Metadata } from 'next';
import './resort-prime.css';
import ResortPrime from '@/components/ResortPrime';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> de resort-prime/index.html (paridade de SEO com o estático).
export const metadata: Metadata = {
  title:
    'Resort Prime Santa Angela: apartamento em Jundiaí | Lotus Brokers',
  description:
    'Resort Prime Santa Angela: 4 torres, apartamentos de 68 a 112 m² e lazer de resort. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/resort-prime' },
  openGraph: {
    type: 'website',
    title: 'Resort Prime Santa Angela, Jundiaí | Lotus Brokers',
    description:
      'Resort Prime Santa Angela: 4 torres, apartamentos de 68 a 112 m² e lazer de resort. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
    images: ['https://www.lotusbrokers.com.br/resort-prime/compartilhar.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Resort Prime Santa Angela',
  caminho: '/resort-prime',
  descricao:
    'Apartamentos de 68 a 112 m² no Engordadouro, em Jundiaí/SP. 4 torres, 618 unidades e mais de 20 itens de lazer.',
  foto: '/resort-prime/compartilhar.jpg',
  construtora: 'Santa Angela Construtora',
  endereco: { rua: 'Av. Caetano Gornati', bairro: 'Engordadouro', cidade: 'Jundiaí' },
  unidades: 618,
  aceitaPet: true,
  lazer: [
    'Fitness Externo', 'Piscina Adulto e Infantil', 'Piscina Coberta Aquecida',
    'Pista de Caminhada · raia 20m', 'Quadra de Beach Tennis', 'Quadra Poliesportiva',
    'Salão de Festas', 'Churrasqueira e Chopeira', 'Brinquedoteca', 'Playground', 'Espaço Teen',
    'Espaço Baby', 'Espaço Pet', 'Espaço Pilates', 'Espaço Horta', 'Espaço Beleza', 'Coworking',
    'Club Prime', 'Academia Céltica',
  ],
  plantas: [
    { nome: 'Planta de 94 m²', m2: 94 },
    { nome: 'Planta de 101 m²', m2: 101 },
    { nome: 'Planta de 109 m²', m2: 109 },
    { nome: 'Planta de 112 m²', m2: 112 },
    { nome: 'Planta de 68 m²', m2: 68 },
    { nome: 'Planta de 110 m²', m2: 110 },
  ],
};

export default function ResortPrimePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <ResortPrime outrosLancamentos={<OutrosLancamentos slug="resort-prime" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
