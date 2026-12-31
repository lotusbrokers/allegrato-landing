import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import LotusImovel from '@/components/LotusImovel';
import { getImovelPublicado, getImoveisCards, type ImovelRow } from '@/lib/imoveis';
import { destinoDoImovelQueSaiu } from '@/lib/imovel-que-saiu';
import { guardarLugar, lugarGuardado } from '@/lib/lugar-dos-imoveis';
import { guiaDoBairro } from '@/lib/bairros';
import { juntarEndereco } from '@/lib/endereco';
import { getCaptadorDoImovel, getCorretoresDoSite } from '@/lib/brokers';
import { hrefDoCorretor } from '@/lib/corretores-perfil';
import { getCondominio } from '@/lib/condominios';
import { condominioDoImovel } from '@/lib/condominio-do-imovel';
import { resumoDescricao } from '@/lib/resumo-imovel';
import { tituloDaPdp } from '@/lib/titulo-imovel';
import { paginaDaCidade } from '@/lib/recortes-busca';

// Rota dinâmica /lotus-imovel/[codigo] — lê cada imóvel do Supabase.
// ISR sob demanda: a página é renderizada no primeiro acesso e cacheada por 1h.
// Nenhum código é pré-renderizado no build: os dados mudam com frequência e
// prerender de tudo no build não agrega aqui.
export const revalidate = 3600;

/**
 * Lista vazia de propósito: é ela que liga o cache acima.
 *
 * Sem generateStaticParams, a rota dinâmica é renderizada a cada visita, e o
 * `revalidate` não tem efeito: até 16/10/2026 as páginas de imóvel saíam com
 * Cache-Control no-store, enquanto bairro, condomínio, artigo e construtora,
 * que declaram a função, saíam do cache. Cada acesso do Google virava consulta
 * ao Supabase, e banco fora do ar derrubava a página. Com a lista vazia, cada
 * imóvel é gerado no primeiro acesso e servido do cache por 1h, inclusive quando
 * o banco oscila; código que não existe vai para a busca do mesmo tipo
 * (lib/imovel-que-saiu.ts; dynamicParams fica no padrão, true).
 */
export function generateStaticParams(): { codigo: string }[] {
  return [];
}

const SITE = 'https://www.lotusbrokers.com.br';

type Params = { params: Promise<{ codigo: string }> };

// Título/descrição derivados do imóvel (mesmo critério do componente).
function tituloDe(imovel: ImovelRow): string {
  if (imovel.titulo?.trim()) return imovel.titulo.trim();
  const tipo = imovel.tipo || imovel.tipo_simplificado || 'Imóvel';
  const q = imovel.suites || imovel.quartos;
  const comodo = imovel.suites ? 'suítes' : 'dormitórios';
  const partes = [tipo];
  if (q) partes.push(`de ${q} ${comodo}`);
  if (imovel.bairro) partes.push(`em ${imovel.bairro}`);
  return partes.join(' ');
}

function capaDe(imovel: ImovelRow): string | undefined {
  const fotos = imovel.fotos ?? [];
  return (fotos.find((f) => f.isCapa) ?? fotos[0])?.url;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { codigo } = await params;
  const imovel = await getImovelPublicado(codigo);
  if (!imovel) {
    return { title: 'Imóvel, Lotus Brokers', robots: { index: false } };
  }
  const titulo = tituloDe(imovel);
  const cidade = imovel.cidade || 'Jundiaí e Itupeva';
  const local = imovel.bairro ? `${imovel.bairro}, ${cidade}` : cidade;
  const capa = capaDe(imovel);
  // Padrao do doc de SEO: tipo, dormitorios, bairro, cidade e preco no title.
  // O preco no titulo e o que faz o resultado do Google competir com portais —
  // quem ve valor antes de clicar clica mais. Titulo e meta NAO sao copy da
  // pagina: aparecem so na aba do navegador e no resultado de busca, entao
  // mexer aqui nao altera nada do que o visitante le no site.
  //
  // Montado dos campos, e nao do `titulo` livre do feed: aquele ja traz preco
  // e metragem, e concatenar o preco de novo dava "R$310.000,00, R$ 310.000".
  // og:title e twitter:title usam o mesmo texto (ver lib/titulo-imovel.ts).
  const title = tituloDaPdp(imovel);
  // 155 caracteres e o que o Google exibe; cortar em 200 no meio de uma palavra
  // deixava reticencias no lugar errado. resumoDescricao corta em fim de frase
  // ou no ultimo espaco.
  const description =
    resumoDescricao(imovel.descricao, 155) ||
    `${titulo} em ${local}. Conheça os detalhes, agende uma visita e fale com o especialista da Lotus.`;
  const url = `${SITE}/lotus-imovel/${codigo}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: 'Lotus Brokers',
      type: 'website',
      url,
      title,
      description,
      images: capa ? [capa] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

// JSON-LD (RealEstateListing + BreadcrumbList) adaptado ao imóvel real.
function buildJsonLd(imovel: ImovelRow, codigo: string) {
  const titulo = tituloDe(imovel);
  const cidade = imovel.cidade || 'Jundiaí e Itupeva';
  const url = `${SITE}/lotus-imovel/${codigo}`;
  const capa = capaDe(imovel);
  const isLocacao = (imovel.finalidade || '').toLowerCase().match(/locac|alug/) != null;
  const preco = isLocacao
    ? (imovel.valor_locacao ?? imovel.valor_venda)
    : (imovel.valor_venda ?? imovel.valor_locacao);

  // RealEstateListing e nao Product: o vocabulario de imovel do schema.org
  // aceita area, dormitorios, banheiros e endereco, que sao justamente os
  // campos que o Google usa para montar o cartao com foto, preco e metragem
  // direto na busca. Product so permitia nome, imagem e oferta.
  //
  // Todo campo sai do banco e so entra quando existe: imovel sem area ou sem
  // CEP nao declara aquela propriedade, em vez de declarar zero. Marcacao que
  // nao corresponde ao conteudo da pagina e penalizada pelo Google, entao dado
  // ausente e melhor do que dado inventado.
  const area = imovel.area_util || imovel.area_total || imovel.metragem_m2 || null;
  const endereco: Record<string, unknown> = { '@type': 'PostalAddress', addressCountry: 'BR' };
  if (imovel.logradouro) endereco.streetAddress = juntarEndereco([imovel.logradouro, imovel.numero]);
  if (imovel.cidade) endereco.addressLocality = imovel.cidade;
  if (imovel.estado) endereco.addressRegion = imovel.estado;
  if (imovel.cep) endereco.postalCode = imovel.cep;

  const product: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: titulo,
    url,
    description:
      imovel.descricao?.trim() ||
      `${titulo} em ${imovel.bairro ? `${imovel.bairro}, ` : ''}${cidade}.`,
    ...(capa ? { image: [capa] } : {}),
    address: endereco,
    ...(area ? { floorSize: { '@type': 'QuantitativeValue', value: area, unitCode: 'MTK' } } : {}),
    ...(imovel.quartos ? { numberOfRooms: imovel.quartos } : {}),
    ...(imovel.banheiros ? { numberOfBathroomsTotal: imovel.banheiros } : {}),
    provider: { '@type': 'RealEstateAgent', name: 'Lotus Brokers', url: SITE },
    ...(preco
      ? {
          offers: {
            '@type': 'Offer',
            price: String(preco),
            priceCurrency: 'BRL',
            availability: 'https://schema.org/InStock',
            url,
            ...(isLocacao ? { businessFunction: 'https://schema.org/LeaseOut' } : {}),
          },
        }
      : {}),
  };

  // A cidade leva à página com todos os imóveis à venda dela, quando existe
  // (lib/recortes-busca; desde 16/11/2026 só Jundiaí). Sem ela, à busca geral.
  const paginaCidade = paginaDaCidade(imovel.cidade);
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Comprar', item: `${SITE}/lotus-busca` },
      ...(imovel.cidade
        ? [{
            '@type': 'ListItem',
            position: 2,
            name: imovel.cidade,
            item: paginaCidade ? `${SITE}/lotus-busca/${paginaCidade.slug}` : `${SITE}/lotus-busca`,
          }]
        : []),
      { '@type': 'ListItem', position: imovel.cidade ? 3 : 2, name: titulo, item: url },
    ],
  };

  return [product, breadcrumb];
}

/** O condomínio e o guia só entram se ainda tiverem página no site. */
async function destinoDoQueSaiu(codigo: string): Promise<string> {
  const lugar = await lugarGuardado(codigo);
  const condominio = lugar?.condominio_id ? await getCondominio(lugar.condominio_id) : null;
  return destinoDoImovelQueSaiu(codigo, {
    condominio: condominioDoImovel(condominio)?.slug,
    guia: guiaDoBairro(lugar?.bairro, lugar?.cidade)?.slug,
  });
}

export default async function LotusImovelPage({ params }: Params) {
  const { codigo } = await params;
  const imovel = await getImovelPublicado(codigo);
  // Vendido, retirado ou fora de aprovação: 307 para o condomínio, o guia do
  // bairro ou a busca do mesmo tipo.
  if (!imovel) redirect(await destinoDoQueSaiu(codigo));
  await guardarLugar(codigo, imovel);

  // O condomínio e o captador vêm junto dos relacionados, sem somar uma ida ao
  // banco no tempo da página. getCondominio devolve null para condomínio não
  // publicado, e aí a seção do condomínio simplesmente não aparece; se a
  // leitura falhar, em produção ele lança e a página segue na versão anterior,
  // como em getImovelPublicado (lib/falha-do-banco.ts). O captador sai no HTML
  // em cache (o cartão não pisca nem consulta o banco por visita); sem ele, o
  // cartão fica no genérico. Uma troca de captador aparece na próxima
  // revalidação, em até 1h.
  const [relacionados, condominio, captador, corretoresDoSite] = await Promise.all([
    getImoveisCards(codigo),
    imovel.condominio_id ? getCondominio(imovel.condominio_id) : null,
    getCaptadorDoImovel(codigo),
    getCorretoresDoSite(),
  ]);
  // O nome no cartão leva à página do captador. Quem não tem página (sem CRECI
  // na Dash) fica sem link: o endereço iria para a listagem.
  const slugDoCaptador = captador ? corretoresDoSite.slugs[captador.id] : undefined;
  const perfilDoCaptador = slugDoCaptador ? hrefDoCorretor(slugDoCaptador) : null;
  const jsonLd = buildJsonLd(imovel, codigo);

  return (
    <>
      {jsonLd.map((obj, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(obj) }}
        />
      ))}
      <LotusImovel
        data={imovel}
        relacionados={relacionados}
        condominio={condominioDoImovel(condominio)}
        captador={captador}
        perfilDoCaptador={perfilDoCaptador}
      />
    </>
  );
}
