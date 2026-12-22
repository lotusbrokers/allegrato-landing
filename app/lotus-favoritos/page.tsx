import type { Metadata } from 'next';
import LotusFavoritos from '@/components/favoritos/LotusFavoritos';
import { lerCodigos, lerConvite } from '@/lib/favoritos/regras';
import { getImoveisBusca } from '@/lib/imoveis';
import { IMAGEM_COMPARTILHAMENTO } from '@/lib/site';

// Fora do índice e do sitemap: o conteúdo é a lista de cada pessoa. O cartão do
// WhatsApp fala com quem recebe a lista, por isso não diz "Meus favoritos".
export const metadata: Metadata = {
  title: 'Meus favoritos | Lotus Brokers',
  description: 'Os imóveis que você guardou no site da Lotus Brokers.',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://www.lotusbrokers.com.br/lotus-favoritos' },
  openGraph: {
    siteName: 'Lotus Brokers',
    type: 'website',
    url: 'https://www.lotusbrokers.com.br/lotus-favoritos',
    title: 'Uma lista de imóveis para você',
    description: 'Veja os imóveis desta lista e diga o que achou.',
    images: [IMAGEM_COMPARTILHAMENTO],
  },
  twitter: { card: 'summary_large_image' },
};

// Montada a cada visita (o ?lista= já exige): com o cache de uma hora da busca,
// um imóvel recém-publicado e já favoritado apareceria aqui como "saiu do site".
// Sem cache não há versão anterior para servir, e por isso o .catch: com o banco
// fora, a página abre sem os imóveis em vez de dar erro.
export default async function LotusFavoritosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { lista, convite } = await searchParams;
  const compartilhados = lerCodigos(typeof lista === 'string' ? lista.split(',') : []);
  const imoveis = await getImoveisBusca().catch((e) => {
    console.error('[lotus-favoritos] imóveis indisponíveis:', e);
    return [];
  });
  return <LotusFavoritos imoveis={imoveis} compartilhados={compartilhados} convite={lerConvite(convite)} />;
}
