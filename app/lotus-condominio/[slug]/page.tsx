import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import LotusCondominio from '@/components/LotusCondominio';
import {
  getCondominio,
  getCondominioPorSlug,
  getCondominiosCards,
  getPrincipalDoRepetido,
  slugCondominio,
  type CondominioRow,
  isCondominioApresentavel,
} from '@/lib/condominios';
import { getImoveisDoCondominio } from '@/lib/imoveis';
import { getLancamentosList, isListItemApresentavel } from '@/lib/lancamentos';
import { descricaoComDados, descricaoDoCondominio, tituloDoCondominio } from '@/lib/metadados-condominio';
import { nomeNaPagina } from '@/lib/nome-do-condominio';
import { comodidadesParaABusca } from '@/lib/comodidades-condominio';
import { textoSemMarkdown } from '@/lib/texto-sem-markdown';
import { guiaDoBairro } from '@/lib/bairros';
import { girar } from '@/lib/girar';

// Rota dinâmica /lotus-condominio/[slug] — lê cada condomínio do Supabase.
//
// O endereço era /lotus-condominio/<uuid> até 28/09/2026. UUID não diz nada a
// quem lê, não ajuda o Google e não dá para ditar no telefone; virou o nome do
// condomínio. As URLs antigas continuam funcionando (ver `resolver`).
//
// As 44 páginas são PRÉ-RENDERIDAS no build (ver generateStaticParams abaixo).
//
// Eram renderizadas sob demanda, com a premissa de que o build não recebia as
// env vars do Supabase. A premissa era falsa: o índice /lotus-condominio sai do
// build com os 44 cards vindos do banco, o que só é possível com acesso a ele.
//
// O custo da premissa errada foi alto. Medido em produção em 28/09/2026, a
// PRIMEIRA visita a cada condomínio levava de 4 a 14 segundos de TTFB — são
// cinco consultas em série, uma delas trazendo as fotos dos 49 cadastros. O
// Googlebot desiste bem antes disso e reduz o rastreio do caminho inteiro: as
// páginas estáticas do site (0,14s) estavam indexadas e as de condomínio não.
//
// Pré-renderizadas, saem do build como arquivo e respondem como as demais. O
// ISR de 1h continua valendo para manter o conteúdo fresco, e dynamicParams
// segue ligado (padrão): condomínio novo no dashboard, ou uma URL antiga com
// UUID, ainda são atendidos sob demanda até o próximo build.
export const revalidate = 3600;

/**
 * Os endereços que entram no build: os MESMOS que o índice e o sitemap listam.
 *
 * Usa isCondominioApresentavel para não gerar página de cadastro que o site
 * não linka. Falha do banco devolve lista vazia em vez de derrubar o build —
 * nesse caso as páginas voltam a ser servidas sob demanda, como antes.
 */
export async function generateStaticParams() {
  try {
    const cards = await getCondominiosCards();
    return cards.filter(isCondominioApresentavel).map((c) => ({ slug: c.slug }));
  } catch (e) {
    console.error('[condominio] generateStaticParams sem banco:', e);
    return [];
  }
}

const SITE = 'https://www.lotusbrokers.com.br';

/** UUID v4 canônico — o formato das URLs antigas. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = { params: Promise<{ slug: string }> };

/** Texto comparável: sem acento, sem caixa. "Jardim Ermida" casa com "jardim ermida". */
function chave(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Peso de proximidade: 2 = mesmo bairro, 1 = mesma cidade, 0 = nem um nem outro.
 *
 * Compara por CONTÉM e não por igualdade porque os dois lados guardam o local de
 * jeitos diferentes: o condomínio tem bairro e cidade em campos separados, o
 * lançamento traz "Bairro · Cidade" numa string só.
 */
function proximidade(texto: string, bairro: string | null, cidade: string | null): number {
  const t = chave(texto);
  const b = chave(bairro);
  const c = chave(cidade);
  if (b && t.includes(b)) return 2;
  if (c && t.includes(c)) return 1;
  return 0;
}

/**
 * Resolve o parâmetro da URL, aceitando slug novo ou UUID antigo.
 *
 * As URLs com UUID ficaram no ar, entraram no sitemap e podem estar indexadas
 * ou salvas por alguém — some-las devolveria 404 para quem já tinha o link. Em
 * vez disso, o UUID encontra o condomínio e a página manda para o endereço novo
 * com 308, que é o que o Google entende como "mudou de lugar para sempre".
 *
 * `redirecionarPara` só vem preenchido nesse caso; para o slug normal é null.
 */
async function resolver(
  param: string,
): Promise<{ cond: CondominioRow | null; redirecionarPara: string | null }> {
  if (UUID.test(param)) {
    const cond = await getCondominio(param);
    return cond
      ? { cond, redirecionarPara: `/lotus-condominio/${slugCondominio(cond.nome)}` }
      : { cond: null, redirecionarPara: null };
  }
  return { cond: await getCondominioPorSlug(param), redirecionarPara: null };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { cond } = await resolver(slug);
  if (!cond) {
    return { title: 'Condomínio, Lotus Brokers', robots: { index: false } };
  }
  const cidade = cond.cidade || 'Jundiaí e Itupeva';
  const capa = (cond.fotos?.find((f) => f.isCapa) ?? cond.fotos?.[0])?.url;
  // O nome que a página mostra (lib/nome-do-condominio). O endereço continua
  // saindo do nome da Dashboard: ver `url` abaixo.
  const nome = nomeNaPagina(cond.nome);
  // Até 70 caracteres, com a cidade (lib/metadados-condominio).
  const title = tituloDoCondominio(nome, cidade);
  // Descrição feita com os dados: bairro, cidade, imóveis à venda com o menor
  // preço e comodidades (N15, 25/11/2026). Conta todos os imóveis com foto do
  // condomínio, e não só os 6 da vitrine, para o número e o "a partir de"
  // valerem para o condomínio inteiro.
  const aVenda = (await getImoveisDoCondominio(cond.id, Number.POSITIVE_INFINITY)).filter((i) => i.fin === 'comprar');
  const precos = aVenda.map((i) => i.priceNum).filter((p) => p > 0);
  const description =
    descricaoComDados({
      nome,
      bairro: cond.bairro,
      cidade: cond.cidade,
      comodidades: comodidadesParaABusca(cond),
      imoveisAVenda: aVenda.length,
      menorPreco: precos.length ? Math.min(...precos) : null,
    }) ??
    // Sem bairro, comodidade nem imóvel: o texto da Dashboard, resumido, com o
    // nome na frente quando o RESUMO não o cita (fases do mesmo condomínio
    // chegaram com a mesma descrição). O texto chega inteiro (o do Altissimi
    // tinha 1.469 caracteres, com listas e emojis) e o Google mostra cerca de
    // 155; o corte é em fim de frase, e o emoji sai só da descrição de busca.
    descricaoDoCondominio(
      (
        textoSemMarkdown(cond.descricao_site) ||
        `Tudo sobre morar no ${nome}, ${cidade}: estrutura, localização e imóveis disponíveis com o especialista da Lotus.`
      ).replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, ''),
      nome,
    );
  // Canonical sempre no endereço novo, mesmo quando se chegou pelo UUID: duas
  // URLs para o mesmo texto é o que o canonical existe para evitar.
  const url = `${SITE}/lotus-condominio/${slugCondominio(cond.nome)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: 'Lotus Brokers',
      type: 'website',
      url,
      title: `Morar no ${nome}, ${cidade}, guia da Lotus`,
      description,
      images: capa ? [capa] : undefined,
    },
    twitter: { card: 'summary_large_image' },
  };
}

// JSON-LD (ApartmentComplex + FAQPage + BreadcrumbList) adaptado ao condomínio.
function buildJsonLd(cond: CondominioRow, slug: string) {
  const cidade = cond.cidade || 'Jundiaí e Itupeva';
  const url = `${SITE}/lotus-condominio/${slug}`;
  const amenities = cond.infra_portaria_24h === true
    ? [{ '@type': 'LocationFeatureSpecification', name: 'Portaria 24h' }]
    : [];

  const apartmentComplex = {
    '@context': 'https://schema.org',
    '@type': 'ApartmentComplex',
    name: cond.nome,
    description:
      textoSemMarkdown(cond.descricao_site) ||
      `${cond.nome} é um condomínio em ${cidade}, procurado por famílias pela estrutura, segurança e qualidade de vida.`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: cond.cidade || undefined,
      addressRegion: cond.estado || 'SP',
      addressCountry: 'BR',
    },
    ...(amenities.length ? { amenityFeature: amenities } : {}),
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Vale a pena morar no ${cond.nome}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `O ${cond.nome} é procurado por famílias em ${cidade} pela combinação de segurança, estrutura de lazer e qualidade de vida. A Lotus conhece o condomínio por dentro.`,
        },
      },
      {
        '@type': 'Question',
        name: `Quais tipos de imóvel existem no ${cond.nome}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'As unidades variam em metragem e configuração. A Lotus tem especialistas que conhecem cada tipo de unidade do condomínio.',
        },
      },
    ],
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Condomínios', item: `${SITE}/lotus-condominio` },
      { '@type': 'ListItem', position: 2, name: cond.nome, item: url },
    ],
  };

  return [apartmentComplex, faq, breadcrumb];
}

/**
 * O guia do bairro do condomínio, para o link "Conhecer o bairro". Até
 * 16/10/2026 o link levava à lista geral de bairros: nenhuma página de
 * condomínio apontava para o guia do próprio bairro. A regra é a mesma da página
 * do imóvel (lib/bairros.ts, guiaDoBairro); sem guia, o link segue para a lista.
 */
function guiaDoCondominio(cond: CondominioRow): { nome: string; slug: string } | null {
  const guia = guiaDoBairro(cond.bairro, cond.cidade);
  return guia ? { nome: guia.nome, slug: guia.slug } : null;
}

export default async function LotusCondominioPage({ params }: Params) {
  const { slug } = await params;
  // Cadastro repetido (um por portaria): 307 para o que fica. Ver
  // lib/condominios-repetidos.ts.
  const principal = await getPrincipalDoRepetido(slug);
  if (principal) redirect(`/lotus-condominio/${principal}`);
  const { cond, redirecionarPara } = await resolver(slug);
  if (redirecionarPara) permanentRedirect(redirecionarPara);
  // null é condomínio que não existe: com o Supabase fora, a leitura lança antes
  // (lib/condominios.ts), e a queda não vira 404 guardado no cache.
  if (!cond) notFound();

  // Em paralelo: os três dependem só do que já temos em mãos. Nenhum tem
  // .catch: com o Supabase fora eles lançam em produção, e o Next segue servindo
  // a versão anterior da página, com as três seções (lib/falha-do-banco.ts).
  // Engolindo o erro, ficava 1 h sem elas.
  const [todosRelacionados, imoveis, lancamentosTodos] = await Promise.all([
    getCondominiosCards(cond.id),
    getImoveisDoCondominio(cond.id),
    getLancamentosList(),
  ]);

  // Semelhantes DE PERTO: mesmo bairro na frente, depois mesma cidade. Sem isso
  // a lista vinha na ordem do banco e um condomínio de Itupeva podia abrir a
  // seção na página de um de Jundiaí.
  //
  // Dentro de cada faixa, em roda pela ordem alfabética a partir deste
  // condomínio (lib/girar, 06/11/2026). Desempatando sempre pelo começo do
  // alfabeto, os mesmos quatro levavam o link de todas as páginas, e o resto
  // só tinha o do índice. O sort é estável: a roda vale dentro de cada peso.
  const porNome = todosRelacionados
    .filter(isCondominioApresentavel)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const depoisDeste = porNome.findIndex((r) => r.nome.localeCompare(cond.nome, 'pt-BR') > 0);
  const relacionados = girar(porNome, depoisDeste)
    .map((r) => ({ r, peso: proximidade(`${r.bairro ?? ''} ${r.cidade ?? ''}`, cond.bairro, cond.cidade) }))
    .sort((a, b) => b.peso - a.peso)
    .map((x) => x.r)
    .slice(0, 4);

  // Lançamentos da MESMA região, só com página própria e foto — card que não
  // leva a lugar nenhum não ajuda quem está comparando.
  //
  // Dentro de cada peso, em roda a partir da posição deste condomínio, como os
  // semelhantes acima e a vitrine das construtoras. Até 02/12/2026 o empate ia
  // para o começo do alfabeto: Allegrato e Altos da Avenida recebiam link de
  // quase todos os condomínios (79 e 64 links de entrada), e 15 das 38 páginas
  // de lançamento (Vigóre, Vivarte, Vistta Castanho…) ficavam com 2 ou 3.
  const daRegiao = lancamentosTodos
    .filter(isListItemApresentavel)
    .filter((l) => l.href)
    .map((l) => ({ l, peso: proximidade(l.neighborhood + ' ' + l.city, cond.bairro, cond.cidade) }))
    .filter((x) => x.peso > 0)
    .sort((a, b) => a.l.name.localeCompare(b.l.name, 'pt-BR'));
  const posicaoDeste = depoisDeste >= 0 ? depoisDeste : porNome.length;
  const lancamentos = girar(daRegiao, daRegiao.length > 0 ? (posicaoDeste * 4) % daRegiao.length : 0)
    .sort((a, b) => b.peso - a.peso)
    .map((x) => x.l)
    .slice(0, 4);
  // A página mostra o nome de lib/nome-do-condominio; o endereço segue o nome
  // da Dashboard. A ordem dos "Perto do" acima também usa o da Dashboard, como
  // os outros cards.
  const naPagina = { ...cond, nome: nomeNaPagina(cond.nome) };
  const jsonLd = buildJsonLd(naPagina, slugCondominio(cond.nome));

  return (
    <>
      {jsonLd.map((obj, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(obj).replace(/</g, '\\u003c') }}
        />
      ))}
      <LotusCondominio
        data={naPagina}
        relacionados={relacionados}
        imoveis={imoveis}
        lancamentos={lancamentos}
        guiaBairro={guiaDoCondominio(cond)}
      />
    </>
  );
}
