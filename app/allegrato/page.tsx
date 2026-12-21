import type { Metadata } from 'next';
import './allegrato.css';
import Allegrato from '@/components/Allegrato';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> do fonte estático.
export const metadata: Metadata = {
  title: 'Allegrato Residencial: apartamentos no Medeiros | Lotus Brokers',
  description:
    'Allegrato Residencial, no Medeiros, Jundiaí: lazer entregue decorado e Minha Casa Minha Vida. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  keywords:
    'Allegrato Residencial, apartamento Medeiros, Jundiaí, Minha Casa Minha Vida, MCMV, Santa Angela, lançamento Jundiaí',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/allegrato' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Allegrato Residencial, Medeiros, Jundiaí | Lotus Brokers',
    description:
      'Lançamento Minha Casa Minha Vida no Medeiros: lazer entregue decorado e condomínio econômico.',
    images: ['/allegrato/a012.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Allegrato Residencial',
  caminho: '/allegrato',
  descricao:
    'Apartamentos de 2 dormitórios, de 55 a 65 m² privativos, no bairro Medeiros, em Jundiaí/SP. 4 torres, 566 unidades e 24 itens de lazer.',
  foto: '/allegrato/a012.jpg',
  construtora: 'Santa Angela Construtora',
  endereco: { rua: 'Av. Juvenal Arantes, 1240', bairro: 'Medeiros', cidade: 'Jundiaí' },
  unidades: 566,
  aceitaPet: true,
  lazer: [
    'Piscinas adulto e infantil', 'Espaço Pet', 'Playground', 'Pista de caminhada',
    'Salão de festas', 'Espaço gourmet', 'Quadra recreativa', 'Academia', 'Brinquedoteca',
    'Coworking', 'Espaço teen', 'Lavanderia', 'Minimercado',
  ],
  plantas: [
    { nome: 'Torre A · Final 01', m2: 55.12, dormitorios: 2 },
    { nome: 'Torre A · Final 08', m2: 63.05, dormitorios: 2 },
    { nome: 'Torre B/C/D · Final 01', m2: 55.12, dormitorios: 2 },
    { nome: 'Torre B/C/D · Final 03', m2: 56.11, dormitorios: 2 },
    { nome: 'Torre B/C/D · Final 08', m2: 57.22, dormitorios: 2 },
    { nome: 'Torre B/C/D · Final 07', m2: 58.96, dormitorios: 2 },
  ],
};

export default function AllegratoPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Allegrato outrosLancamentos={<OutrosLancamentos slug="allegrato" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
