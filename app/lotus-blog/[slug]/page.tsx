import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LotusBlog from '@/components/LotusBlog';
import {
  POSTS,
  hrefDoArtigo,
  relacionados,
  resumoDoPost,
  type BairrosDoBloco,
  type BlocoArtigo,
  type EmpreendimentoDoArtigo,
  type LinkArtigo,
  type Post,
} from '@/lib/blog-posts';
import { publicados } from '@/lib/blog-agenda';
import { BAIRROS } from '@/lib/bairros';
import { getImoveisBusca } from '@/lib/imoveis';
import { getLancamentosList, type LancamentoListItem } from '@/lib/lancamentos';
import { loteamentos } from '@/lib/loteamentos';
import { prepararCorpo, type AlvoDeLink } from '@/lib/texto-com-links';

/**
 * Página própria de cada artigo do blog: /lotus-blog/<id>.
 *
 * É o que faz o artigo existir para o Google. Até 21/09/2026 todos abriam
 * dentro de /lotus-blog, trocando a tela sem mudar o endereço: para a busca
 * era uma página só, com a descrição genérica do blog, e nenhum artigo podia
 * aparecer sozinho num resultado nem ser compartilhado por link.
 *
 * Aqui cada um tem título, descrição (o `excerpt`, que é a meta description
 * que a Lotus manda junto com o texto), canonical, Open Graph para o link
 * compartilhado e dados estruturados de artigo — tudo no HTML que o servidor
 * entrega, sem depender de JavaScript.
 *
 * AGENDA. Artigo com data futura em `publicadoEm` dá 404 até o dia chegar,
 * do mesmo jeito que some da listagem. Sem isso, bastaria adivinhar o
 * endereço para ler um texto que ainda não saiu.
 *
 * Revalida de hora em hora pelo mesmo motivo de /lotus-blog: o artigo
 * agendado entra no ar sem depender de deploy.
 */
export const revalidate = 3600;

// Domínio vem da env (NEXT_PUBLIC_SITE_URL), como nas demais rotas.
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lotusbrokers.com.br';

type Params = { params: Promise<{ slug: string }> };

/** O artigo, se existir e já tiver saído. Um critério só para a página e os metadados. */
function artigoNoAr(slug: string): Post | null {
  return publicados(POSTS).find((p) => p.id === slug) ?? null;
}

export function generateStaticParams() {
  return publicados(POSTS).map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = artigoNoAr(slug);
  if (!post) {
    return { title: 'Artigo não encontrado | Blog Lotus', robots: { index: false } };
  }

  const url = `${SITE}${hrefDoArtigo(post.id)}`;
  const titulo = post.tituloSeo ?? post.title;
  return {
    // "| Blog Lotus" só quando cabe nos 70 caracteres: o Google já mostra o nome
    // do site no resultado, e 21 títulos passavam de 70 com ele (diagnóstico de
    // 16/11/2026). Para os que passam mesmo sem ele, o caminho é o tituloSeo.
    title: `${titulo} | Blog Lotus`.length <= 70 ? `${titulo} | Blog Lotus` : titulo,
    description: post.excerpt,
    alternates: { canonical: url },
    openGraph: {
      siteName: 'Lotus Brokers',
      type: 'article',
      locale: 'pt_BR',
      url,
      title: titulo,
      description: post.excerpt,
      publishedTime: post.publicadoEm,
      section: post.cat,
      ...(post.img ? { images: [`${SITE}${post.img}`] } : {}),
    },
    twitter: { card: 'summary_large_image' },
  };
}

// BlogPosting + BreadcrumbList. A data é só o dia (`publicadoEm`): é o que a
// Lotus informa, e um horário aqui seria inventado.
function jsonLd(post: Post) {
  const url = `${SITE}${hrefDoArtigo(post.id)}`;
  const lotus = { '@type': 'Organization', name: 'Lotus Brokers', url: SITE };
  const artigo = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    // O Google corta headline acima de 110 caracteres: o título curto vale aqui.
    headline: post.tituloSeo ?? post.title,
    description: post.excerpt,
    ...(post.img ? { image: `${SITE}${post.img}` } : {}),
    datePublished: post.publicadoEm,
    articleSection: post.cat,
    inLanguage: 'pt-BR',
    author: lotus,
    publisher: lotus,
    mainEntityOfPage: url,
    url,
  };
  const migalhas = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE}/lotus-blog` },
      { '@type': 'ListItem', position: 2, name: post.title, item: url },
    ],
  };
  return [artigo, migalhas];
}

// "<" vira < para que nenhum texto de artigo consiga fechar o <script>
// antes da hora. O JSON continua o mesmo para quem o lê.
const paraScript = (obj: unknown) => JSON.stringify(obj).replace(/</g, '\\u003c');

/**
 * Guias de bairro que viram link na primeira vez que o artigo cita o bairro.
 *
 * Ficam de fora os nomes que também são palavra comum ou bairro de outra
 * cidade: "Centro" tem guia em Jundiaí e em Itupeva, e "Retiro", "Aeroporto" e
 * "Jardim Primavera" aparecem no texto com outro sentido. Bonfiglioli e
 * Vianelo, as duas partes do Vianelo Bonfiglioli, levam ao guia dele, e o
 * Recanto IV Centenário é o outro nome do Recanto Quarto Centenário.
 *
 * Desde 17/11/2026 (post dos melhores lugares para morar em Itupeva), o nome
 * ambíguo fica de fora, mas o guia não: "Centro de Itupeva" e "Centro de
 * Jundiaí" levam cada um ao seu, e "São Venâncio" ao do Residencial São Venâncio.
 */
const NOMES_AMBIGUOS = new Set(['Centro', 'Retiro', 'Aeroporto', 'Jardim Primavera']);
const OUTROS_NOMES: Record<string, string[]> = {
  'vianelo-bonfiglioli': ['Bonfiglioli', 'Vianelo'],
  'recanto-quarto-centenario': ['Recanto IV Centenário'],
  'centro-itupeva': ['Centro de Itupeva'],
  'centro-jundiai': ['Centro de Jundiaí'],
  'residencial-sao-venancio': ['São Venâncio'],
};

function alvosDosGuias(): AlvoDeLink[] {
  return BAIRROS.filter((b) => b.publicado).flatMap((b) =>
    [...(NOMES_AMBIGUOS.has(b.nome) ? [] : [b.nome]), ...(OUTROS_NOMES[b.slug] ?? [])].map((nome) => ({
      nome,
      href: `/lotus-bairro/${b.slug}`,
    })),
  );
}

const normalizar = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const posicaoNoBloco = (sel: BairrosDoBloco, bairro: string) => sel.bairros.findIndex((b) => normalizar(b) === normalizar(bairro));
const estaNoBloco = (sel: BairrosDoBloco, bairro: string, cidade: string) =>
  normalizar(cidade) === normalizar(sel.cidade) && posicaoNoBloco(sel, bairro) >= 0;

/** Cartão da vitrine para o artigo. Só para lançamento que tem página (`href`). */
const cartaoDoLancamento = (l: LancamentoListItem): EmpreendimentoDoArtigo => ({
  nome: l.name,
  href: l.href as string,
  img: l.img,
  // Bairro e cidade, como a vitrine. O estágio fica de fora pelo mesmo motivo
  // de lá: o cadastro grava texto livre ("Obras", "Pronto", frase de entrega
  // prevista) e o badge saiu dos cards.
  detalhe: [l.neighborhood, l.city].filter(Boolean).join(' · '),
});

const temAnuncio = (b: Exclude<BlocoArtigo, string>) => Boolean(b.imoveisNosBairros || b.lancamentosNosBairros || b.loteamentos);

/**
 * Troca os blocos de imóveis e lançamentos pelo que está anunciado agora. Os
 * pedidos por bairro saem na ordem em que os bairros foram escritos (o mais
 * perto primeiro): imóveis como lista de links, lançamentos como cartões com a
 * foto da vitrine (desde 04/11/2026). O de loteamentos traz os lançamentos de
 * lote de qualquer bairro (desde 23/12/2026). Sem anúncio, o bloco some. Com o
 * banco fora do ar, em produção as duas leituras lançam, e o Next segue
 * servindo a versão anterior do artigo, com os blocos (lib/falha-do-banco.ts).
 */
async function comAnuncios(corpo: BlocoArtigo[]): Promise<BlocoArtigo[]> {
  if (!corpo.some((b) => typeof b !== 'string' && temAnuncio(b))) return corpo;
  const [imoveis, lancamentos] = await Promise.all([getImoveisBusca(), getLancamentosList()]);
  return corpo.flatMap((bloco): BlocoArtigo[] => {
    if (typeof bloco === 'string' || !temAnuncio(bloco)) return [bloco];
    const links: LinkArtigo[] = [];
    const selImoveis = bloco.imoveisNosBairros;
    if (selImoveis) {
      links.push(
        ...imoveis
          .filter((im) => im.fin === 'comprar' && estaNoBloco(selImoveis, im.neighborhood, im.city))
          .sort((a, b) => posicaoNoBloco(selImoveis, a.neighborhood) - posicaoNoBloco(selImoveis, b.neighborhood))
          .map((im) => ({ texto: `${im.type} em ${im.neighborhood}`, href: `/lotus-imovel/${im.codigo}`, detalhe: im.price })),
      );
    }
    const empreendimentos: EmpreendimentoDoArtigo[] = [];
    const selLancamentos = bloco.lancamentosNosBairros;
    if (selLancamentos) {
      empreendimentos.push(
        ...lancamentos
          .filter((l) => l.href && estaNoBloco(selLancamentos, l.neighborhood, l.city))
          .sort((a, b) => posicaoNoBloco(selLancamentos, a.neighborhood) - posicaoNoBloco(selLancamentos, b.neighborhood))
          .map(cartaoDoLancamento),
      );
    }
    if (bloco.loteamentos) {
      empreendimentos.push(...loteamentos(lancamentos, bloco.loteamentos.primeiro).map(cartaoDoLancamento));
    }
    if (!links.length && !empreendimentos.length) return [];
    return [
      {
        titulo: bloco.titulo,
        nivel: bloco.nivel,
        ...(links.length ? { links } : {}),
        ...(empreendimentos.length ? { empreendimentos } : {}),
      },
    ];
  });
}

export default async function LotusBlogArtigoPage({ params }: Params) {
  const { slug } = await params;
  const post = artigoNoAr(slug);
  if (!post) notFound();

  // Só o que a página desenha vai para o componente de cliente: o artigo aberto
  // e os três relacionados. Até 16/10/2026 iam os 26 artigos inteiros.
  const corpo = prepararCorpo(await comAnuncios(post.body), alvosDosGuias());
  const artigo = { ...resumoDoPost(post), tldr: post.tldr, corpo };
  const outros = relacionados(publicados(POSTS), post).map(resumoDoPost);

  return (
    <>
      {jsonLd(post).map((obj, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: paraScript(obj) }} />
      ))}
      <LotusBlog artigo={artigo} relacionados={outros} />
    </>
  );
}
