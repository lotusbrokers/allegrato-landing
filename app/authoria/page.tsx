import type { Metadata } from 'next';
import './authoria.css';
import Authoria from '@/components/Authoria';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> de authoria/index.html (paridade de SEO com o estático).
export const metadata: Metadata = {
  title: 'Authoria by Tebas: apartamentos em Jundiaí | Lotus Brokers',
  description:
    'Authoria by Tebas, em Jundiaí: 3 e 4 suítes de 137 a 211 m², arquitetura HOCH, paisagismo Benedito Abbud e piscina coberta. Agende a visita ao decorado.',
  keywords:
    'Authoria by Tebas, apartamento Jundiaí, alto padrão Jundiaí, 4 suítes Jundiaí, 3 suítes, lançamento Jundiaí, Jardim Santa Teresa, Tebas, apartamento de luxo, imóvel Jundiaí',
  authors: [{ name: 'Tebas' }],
  // Canonical na própria página desde 02/10/2026. Antes apontava para o site da
  // construtora, e o Google tratava esta página como cópia daquela: ela não
  // aparecia como página da Lotus. Decisão da Lotus: todas as landings no Google.
  alternates: { canonical: 'https://www.lotusbrokers.com.br/authoria' },
  openGraph: {
    type: 'website',
    title: 'Authoria by Tebas | Alto padrão em Jundiaí, 3 e 4 suítes',
    description:
      'Um encontro raro entre exclusividade, natureza e arquitetura. Apartamentos de 137 a 211 m² em Jundiaí, com lazer completo. Entrega Agosto/2026.',
    images: ['/authoria/a046.jpg'],
    locale: 'pt_BR',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Authoria by Tebas',
  caminho: '/authoria',
  descricao:
    'Apartamentos de 3 e 4 suítes, de 137 a 211 m², no Jardim Santa Teresa, em Jundiaí/SP. 4 torres e 102 unidades.',
  foto: '/authoria/a046.jpg',
  construtora: 'Tebas Construtora e Incorporadora',
  endereco: { rua: 'Rua Ernesto Rappa', bairro: 'Jardim Santa Teresa', cidade: 'Jundiaí' },
  unidades: 102,
  aceitaPet: true,
  lazer: [
    'Piscinas adulto e infantil', 'Deck molhado', 'Piscina coberta', 'Gourmet', 'Beach tennis',
    'Fitness', 'Yoga e pilates', 'SPA e relaxamento', 'Sauna', 'Beauty', 'Salão de festas',
    'Espaço massagem', 'Praça zen', 'Brinquedoteca', 'Playground', 'Lazer juvenil', 'Coworking',
    'Praça central', 'Mini market', 'Pet care', 'Bicicletário',
  ],
  plantas: [
    { nome: '3 suítes · Torres A e D', m2: 137.39, dormitorios: 3 },
    { nome: '4 suítes · Torres B e C', m2: 211.91, dormitorios: 4 },
  ],
};

export default function AuthoriaPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <Authoria outrosLancamentos={<OutrosLancamentos slug="authoria" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
