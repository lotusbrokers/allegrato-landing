import LotusHome from '@/components/LotusHome';
import { type DevelopmentCard } from '@/lib/developments';
import { getLancamentos, isApresentavel, type LancamentoCard } from '@/lib/lancamentos';
import { getImoveisBusca, oportunidadesDaSemana } from '@/lib/imoveis';
import { getCondominiosCards, isCondominioApresentavel } from '@/lib/condominios';
import { BAIRROS } from '@/lib/bairros';
import { GUIAS_DA_HOME, POSTS, resumoDoPost } from '@/lib/blog-posts';
import { publicados } from '@/lib/blog-agenda';
import { imovelDoGuia } from '@/lib/bairros-taxonomia';
import { FAQ_HOME } from '@/lib/home-faq';
import { TIPOS_DA_HOME, cidadesComDestino, condominiosComImoveis, tiposComDestino } from '@/lib/home-listas';
import { CIDADES_ATENDIDAS } from '@/lib/site';

// ISR: revalida a cada 1h. O Portal é praticamente read-only; revalidação
// on-demand (trigger do dash → /api/revalidate) entra numa fase futura.
export const revalidate = 3600;

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lotusbrokers.com.br';

/**
 * FAQPage das perguntas que a home realmente exibe.
 *
 * Sai de FAQ_HOME, a mesma fonte que a seção desenha: assim o schema não pode
 * divergir do que está na tela — anunciar pergunta invisível é justamente o
 * que o Google proíbe em FAQPage.
 */
function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'pt-BR',
    mainEntity: FAQ_HOME.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
    isPartOf: { '@id': `${SITE}/#site` },
  };
}

/**
 * WebSite de primeiro nível, na home: é daqui que o Google tira o nome do site
 * que aparece acima do endereço nos resultados. Até 16/10/2026 ele só existia
 * aninhado no FAQPage, sem nome, e numa cópia na /lotus-busca com uma busca
 * apontando para /comprar, endereço que não existe.
 *
 * Os nomes alternativos são os que a própria Lotus usa nos títulos das páginas.
 * O publisher aponta para o RealEstateAgent do layout pelo @id.
 */
function siteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE}/#site`,
    name: 'Lotus Brokers',
    alternateName: ['Imobiliária Lotus Brokers', 'Lotus Brokers Imobiliária'],
    url: `${SITE}/`,
    inLanguage: 'pt-BR',
    publisher: { '@id': `${SITE}/#imobiliaria` },
  };
}

function toDevelopment(c: LancamentoCard): DevelopmentCard {
  return {
    name: c.name,
    location: c.location,
    stage: c.stage,
    builder: c.builder,
    specs: c.specs,
    price: c.price,
    exclusive: c.exclusive,
    img: c.img,
    href: c.href,
  };
}

// A regra "só entra quem tem página própria" mudou de lugar: agora vale também
// para /lotus-lancamentos, então mora em lib/lancamentos.ts e as duas páginas a
// herdam. Mantê-la aqui viraria uma segunda cópia para divergir.

/**
 * A vitrine da home, na ordem exata pedida pela Lotus.
 *
 * /lotus-lancamentos ordena por nome e a home mostra seis. Sem esta lista a
 * ordem seria alfabética, que é acaso e não curadoria: quem decide o que abre
 * a home é quem edita esta linha.
 *
 * Os slugs daqui vêm primeiro, na ordem escrita; o resto segue a ordem da
 * listagem. Slug que não existir mais é simplesmente ignorado, então tirar uma
 * landing do ar não quebra a home nem exige mexer aqui — mas a vaga dela é
 * preenchida pelo próximo da ordem alfabética, e não pelo seguinte desta lista.
 *
 * Pedido de 08/09/2026: Castanheira, Allegrato, Santorini, Mistral, Oasis,
 * Auten. São seis, o mesmo número que DESTAQUES_NA_HOME em LotusHome.tsx —
 * mexer num sem o outro deixa a lista curada pela metade ou com sobra.
 */
const DESTAQUES_DA_HOME: readonly string[] = [
  '/reserva-castanheira',
  '/allegrato',
  '/santorini',
  '/mistral-jundiai',
  '/oasis',
  '/auten-jundiai',
];

/**
 * Capa que vale SÓ na home, por empreendimento.
 *
 * Pedido da Lotus em 24/09/2026: as fotos enviadas entram como capa dos cards
 * de Reserva Castanheira, Allegrato e Santorini na home — e só na home. Em
 * /lotus-lancamentos e na página da construtora os três seguem com a capa que
 * vem do dashboard.
 *
 * Por isso não usa CAPAS_CURADAS de lib/lancamentos.ts: aquele mapa troca a
 * capa em todo lugar e existe para contornar cadastro sem foto. Aqui a foto do
 * banco está boa; o que muda é a vitrine da home, que é curadoria.
 *
 * Chave = o href da landing, a mesma de DESTAQUES_DA_HOME. Não o nome: a
 * grafia vinda do dashboard varia e já quebrou casamento por nome antes.
 * Valor = caminho em public/ (o arquivo precisa existir lá).
 *
 * Para devolver um card à capa do dashboard, apagar a linha dele.
 */
const CAPAS_DA_HOME: Record<string, string> = {
  '/reserva-castanheira': '/capas-home/reserva-castanheira.jpg',
  '/allegrato': '/capas-home/allegrato.jpg',
  '/santorini': '/capas-home/santorini.jpg',
};

/** Troca a capa dos que estão no mapa; os demais passam intactos. */
function comCapaDaHome(d: DevelopmentCard): DevelopmentCard {
  const capa = CAPAS_DA_HOME[d.href ?? ''];
  return capa ? { ...d, img: capa } : d;
}

/**
 * Empreendimentos que entram na vitrine "Oportunidades da semana" junto com os
 * imóveis exclusivos.
 *
 * Existe porque a vitrine é de IMÓVEIS e a Lotus quis um LANÇAMENTO junto
 * (Reserva Castanheira, 28/09/2026). São coisas diferentes, e o card de cada um
 * diz qual é — sem isso, um loteamento em obras apareceria como pronto para
 * morar.
 *
 * Chave = o href da landing, igual a DESTAQUES_DA_HOME e CAPAS_DA_HOME. Vem
 * primeiro na fileira, na ordem escrita aqui. Href que não existir mais na
 * listagem é ignorado sozinho.
 */
const VITRINE_FIXA: readonly string[] = ['/reserva-castanheira'];

/** Os destaques na frente, preservando a ordem original para os demais. */
function comDestaquesNaFrente(lista: DevelopmentCard[]): DevelopmentCard[] {
  const destaque = (d: DevelopmentCard) => DESTAQUES_DA_HOME.indexOf(d.href ?? "");
  return [...lista].sort((a, b) => {
    const ia = destaque(a), ib = destaque(b);
    if (ia === ib) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

export default async function LotusHomePage() {
  // Fonte = SÓ o banco (Supabase). Sem mock de fallback: a home mostra
  // exclusivamente os lançamentos apresentáveis (foto + localização) da view
  // portal_lancamentos. Se vier vazio (banco sem dados / falha), passa undefined
  // e o componente cai no seu fallback interno — rede de segurança contra página
  // vazia, não completa a lista com mock.
  // A falha dos condomínios não pode derrubar a home: sem eles a vitrine some
  // e o resto da página continua. Lançamentos e imóveis já se protegem nas
  // suas próprias camadas.
  const [cards, imoveis, condominiosTodos] = await Promise.all([
    getLancamentos(),
    getImoveisBusca(),
    getCondominiosCards().catch((e) => {
      console.error('[home] condomínios indisponíveis:', e);
      return [];
    }),
  ]);
  const apresentaveis = comDestaquesNaFrente(
    cards.filter(isApresentavel).map(toDevelopment).map(comCapaDaHome),
  );
  const developments = apresentaveis.length > 0 ? apresentaveis : undefined;

  // Contagem real por bairro, pelo MESMO critério de getImoveisPorBairro
  // (imovelDoGuia): o guia conta a si e aos sub-bairros que pertencem a ele,
  // na mesma cidade. Comparar só com b.nome zerava o card de um guia enquanto
  // a página dele listava imóveis cadastrados com o nome do sub-bairro.
  const bairroCounts: Record<string, number> = {};
  for (const b of BAIRROS) bairroCounts[b.slug] = imoveis.filter((im) => imovelDoGuia(im, b)).length;

  // Os tres destaques do blog saem da MESMA fonte de /lotus-blog e respeitam o
  // agendamento: artigo marcado para amanha nao pode vazar na home hoje.
  const noAr = publicados(POSTS);
  const destaques = noAr.slice(0, 3).map(resumoDoPost);
  const guias = GUIAS_DA_HOME.flatMap(({ tag, id }) => {
    const post = noAr.find((p) => p.id === id);
    return post ? [{ ...resumoDoPost(post), tag }] : [];
  });

  // "Oportunidades da semana": sai da lista de imóveis que JÁ foi buscada acima
  // para a contagem por bairro — nenhuma ida extra ao banco. Só exclusivos, e
  // entre eles a ordem é a dos selos do dashboard (ver oportunidadesDaSemana).
  const oportunidades = oportunidadesDaSemana(imoveis);

  // Os empreendimentos curados da vitrine, na ordem de VITRINE_FIXA. Saem da
  // mesma lista de lançamentos que a home já usa, então herdam capa e preço do
  // dashboard sem nada escrito à mão.
  const vitrineFixa = VITRINE_FIXA.map((href) =>
    apresentaveis.find((d) => d.href === href),
  ).filter((d): d is DevelopmentCard => Boolean(d));

  // Doze na vitrine: o suficiente para a faixa ter o que deslizar sem carregar
  // 48 imagens na home. O resto está no índice, que é onde o "ver todos" leva.
  const condominios = condominiosTodos
    .filter(isCondominioApresentavel)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .slice(0, 12);

  // As listas do fim da home, com destino real (lib/home-listas): os tipos de
  // imóvel com a página ou a busca de cada um, os condomínios com imóvel à venda
  // que a vitrine acima não mostra, e as cidades com a página ou a busca.
  const listaDeTipos = tiposComDestino(TIPOS_DA_HOME, imoveis);
  const listaDeCondominios = condominiosComImoveis(
    condominiosTodos.filter(isCondominioApresentavel),
    imoveis,
    new Set(condominios.map((c) => c.id)),
  );
  const listaDeCidades = cidadesComDestino(CIDADES_ATENDIDAS, imoveis);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd()) }} />
      {/* "<" escapado: nenhum texto de resposta pode fechar o <script> antes da hora. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd()).replace(/</g, '\\u003c') }}
      />
      <LotusHome
        developments={developments}
        bairroCounts={bairroCounts}
        posts={destaques}
        guias={guias}
        oportunidades={oportunidades}
        vitrineFixa={vitrineFixa}
        condominios={condominios}
        listaDeTipos={listaDeTipos}
        listaDeCondominios={listaDeCondominios}
        listaDeCidades={listaDeCidades}
      />
    </>
  );
}
