import type { Metadata } from 'next';
import './doppio-jundiai.css';
import DoppioJundiai from '@/components/DoppioJundiai';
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
  title: 'Doppio Jundiaí: alto padrão em Campos Elísios | Lotus Brokers',
  description:
    'Doppio Jundiaí: apartamentos de alto padrão de 156 a 442 m² no Jardim Campos Elísios, com living de pé-direito duplo de 5,60 m, gardens e coberturas duplex.',
  keywords:
    'Doppio Jundiaí, apartamento alto padrão Jundiaí, Campos Elísios, pé-direito duplo, cobertura duplex, garden Jundiaí',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/doppio-jundiai' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Doppio Jundiaí, Alto padrão em Campos Elísios',
    description:
      'Living com pé-direito duplo de 5,60 m. De 156 a 442 m², em Jundiaí/SP.',
    images: ['/doppio-jundiai/a015.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Doppio Jundiaí',
  caminho: '/doppio-jundiai',
  descricao:
    'Apartamentos de 3 e 4 suítes, de 156 a 210 m², gardens e coberturas de até 442 m², no Campos Elísios, em Jundiaí/SP. Torre única com 106 unidades.',
  foto: '/doppio-jundiai/a015.jpg',
  construtora: 'Construtora Marino e REM Construtora',
  endereco: {
    rua: 'Av. Luiz Gonzaga Martins Guimarães, 725',
    bairro: 'Campos Elísios',
    cidade: 'Jundiaí',
  },
  unidades: 106,
  aceitaPet: true,
  lazer: [
    'Piscina', 'Spa', 'Sauna', 'Fitness', 'Club House', 'Espaço Gourmet', 'Salão de Festas',
    'Salão de Jogos', 'Yoga', 'Beauty Care', 'Brinquedoteca', 'Pet Place', 'Mini Mercado',
  ],
  plantas: [
    { nome: 'Planta Tipo · Finais 3 e 4', m2: 156, dormitorios: 3 },
    { nome: 'Planta Tipo · Finais 2 e 5', m2: 191, dormitorios: 4 },
    { nome: 'Planta Tipo · Finais 1 e 6', m2: 210, dormitorios: 3 },
    { nome: 'Garden I', m2: 212, dormitorios: 4 },
    { nome: 'Garden II', m2: 186, dormitorios: 3 },
    { nome: 'Garden III', m2: 244, dormitorios: 3 },
    { nome: 'Cobertura Plana', m2: 442, dormitorios: 4 },
    { nome: 'Cobertura Plana II', m2: 434, dormitorios: 4 },
    { nome: 'Cobertura Duplex I', m2: 375, dormitorios: 4 },
    { nome: 'Cobertura Duplex II', m2: 307, dormitorios: 4 },
    { nome: 'Cobertura Duplex III', m2: 374, dormitorios: 4 },
  ],
};

export default function DoppioJundiaiPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <DoppioJundiai outrosLancamentos={<OutrosLancamentos slug="doppio-jundiai" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
