import type { Metadata, Viewport } from 'next';
import './portal-dos-lagos.css';
import PortalDosLagos from '@/components/PortalDosLagos';
import OutrosLancamentos from '@/components/OutrosLancamentos';
import AtalhosLanding from '@/components/AtalhosLanding';
import LightboxPlantas from '@/components/LightboxPlantas';
import RodapeLotus from '@/components/RodapeLotus';
import { jsonLdDoEmpreendimento, type Empreendimento } from '@/lib/json-ld-empreendimento';

// O bloco "Outros lançamentos" lê a vitrine (Dashboard + cards do código):
// a página é refeita a cada hora, como a listagem de lançamentos.
export const revalidate = 3600;

// Metadata portada do <head> do fonte portal-dos-lagos (title/description EXATOS).
// canonical / OpenGraph seguem a convenção das demais landings.
export const viewport: Viewport = { themeColor: '#091b20' };

export const metadata: Metadata = {
  title: 'Portal dos Lagos: loteamento em Jundiaí | Lotus Brokers',
  description:
    'Portal dos Lagos, em Jundiaí: loteamento com clube e portaria blindada, a 45 min de SP. Atendimento pela Imobiliária Lotus Brokers, autorizada a comercializar os empreendimentos da Santa Angela.',
  alternates: {
    // Era imobiliariajapi.com.br — apontava o canonical para o domínio antigo,
    // dizendo ao Google que a versão oficial desta página vive fora do site.
    // Alinhado com o domínio usado por todas as outras landings.
    canonical: 'https://www.lotusbrokers.com.br/portal-dos-lagos',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: 'Portal dos Lagos, loteamento residencial em Jundiaí | Imobiliária Lotus Brokers',
    description:
      'Portal dos Lagos: loteamento residencial de alto padrão em Jundiaí/SP, a 45 min de São Paulo. Clube completo, portaria blindada e infraestrutura premium.',
    images: ['/portal-dos-lagos/a001.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Portal dos Lagos, loteamento residencial em Jundiaí | Imobiliária Lotus Brokers',
    description:
      'Clube completo, portaria blindada e infraestrutura premium em Jundiaí/SP, a 45 min de São Paulo.',
    images: ['/portal-dos-lagos/a001.jpg'],
  },
};

// Dados do empreendimento para o Google (lib/json-ld-empreendimento.ts), só com
// o que esta página mostra.
const EMPREENDIMENTO: Empreendimento = {
  tipo: 'Residence',
  nome: 'Portal dos Lagos',
  caminho: '/portal-dos-lagos',
  descricao:
    'Loteamento residencial entregue em Jundiaí/SP, com lotes para construir e mais de 17 itens de lazer.',
  foto: '/portal-dos-lagos/a001.jpg',
  construtora:
    'Santa Angela Construtora, Capital Empreendimentos e Participações e Mac Lucer Empreendimentos',
  endereco: { cidade: 'Jundiaí' },
  lazer: [
    'Salão de festas', 'Piscina adulto e infantil', 'Espaço fitness (yoga, pilates e academia)',
    'Fitness externo', 'Playground Kids', 'Playground baby', 'Brinquedoteca', 'Pet Place',
    '2 Churrasqueiras', 'Espaço gourmet', 'Praças', 'Campo gramado',
    'Quadra de beach tênis c/ arquibancada', 'Quadra de tênis', 'Pista de caminhada', 'Paraciclo',
  ],
};

export default function PortalDosLagosPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdDoEmpreendimento(EMPREENDIMENTO)) }}
      />
      <PortalDosLagos outrosLancamentos={<OutrosLancamentos slug="portal-dos-lagos" />} />
      <RodapeLotus />
      <AtalhosLanding />
      <LightboxPlantas />
    </>
  );
}
