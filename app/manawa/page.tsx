import type { Metadata, Viewport } from 'next';
import './manawa.css';
import Manawa from '@/components/Manawa';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> de manawa/index.html (paridade de SEO com o estático).
export const viewport: Viewport = { themeColor: '#2c1e10' };

export const metadata: Metadata = {
  title: 'Manawa Residencial: apartamentos em Jundiaí | Lotus Brokers',
  description:
    'Manawa Residencial, em Jundiaí: apartamentos de 65,96 a 102,79 m², 2 e 3 dorms com suíte, mais de 15 itens de lazer e vagas cobertas.',
  keywords:
    'Manawa Residencial, apartamento Jundiaí, 2 dormitórios Jundiaí, 3 dormitórios suíte, lançamento Jundiaí, apartamento com lazer Jundiaí, Recanto Quarto Centenário, MacLucer',
  alternates: {
    // Era imobiliariajapi.com.br — mesmo problema do Portal dos Lagos: o
    // canonical apontava para o domínio antigo.
    canonical: 'https://www.lotusbrokers.com.br/manawa',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Manawa Residencial em Jundiaí | 2 e 3 Dormitórios com Suíte',
    description:
      '65,96 a 102,79 m², 2 e 3 dormitórios com suíte, +15 itens de lazer e vagas 100% cobertas. Obras em andamento em Jundiaí/SP.',
    images: [
      'https://www.lotusbrokers.com.br/manawa/compartilhar.jpg',
    ],
  },
  twitter: {
    card: 'summary_large_image',
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Manawa Residencial',
  caminho: '/manawa',
  descricao:
    'Apartamentos de 2 e 3 dormitórios, de 65,96 a 102,79 m², no Recanto Quarto Centenário, em Jundiaí/SP. 2 torres e 158 unidades.',
  foto: '/manawa/compartilhar.jpg',
  construtora: 'MacLucer Empreendimentos',
  endereco: {
    rua: 'Rua Aristides Mariotti, 336',
    bairro: 'Recanto Quarto Centenário',
    cidade: 'Jundiaí',
    cep: '13211-740',
  },
  unidades: 158,
  aceitaPet: true,
  lazer: [
    'Piscina adulto', 'Piscina infantil', 'Piscina coberta', 'Espelho d\'água', 'Deck',
    'Salão de festas', 'Village Garden', 'Espaço gourmet', 'Churrasqueira', 'Brinquedoteca',
    'Salão de jogos', 'Playground', 'Quadra recreativa', 'Academia', 'Home office', 'Pet place',
    'Lavanderia compartilhada', 'Mini-market',
  ],
  plantas: [
    {
      nome: '3 dormitórios (1 suíte) + escritório · Torre A',
      m2: 102.79,
      dormitorios: 3,
    },
    { nome: '3 dormitórios (1 suíte) · Torre B', m2: 94.62, dormitorios: 3 },
    { nome: '2 suítes + lavabo · Torre A', m2: 76.27, dormitorios: 2 },
    { nome: '2 dormitórios (1 suíte) · Torre B', m2: 65.96, dormitorios: 2 },
  ],
};

export default function ManawaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Manawa outrosLancamentos={<OutrosLancamentos slug="manawa" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
