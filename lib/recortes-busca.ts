/**
 * Recortes da busca: páginas de /lotus-busca que já abrem filtradas, num
 * endereço próprio (/lotus-busca/<slug>), com título, H1 e descrição próprios.
 *
 * Pedido da Lotus em 04/11/2026: "casas em Jundiaí" e "casas em Itupeva", fora
 * do menu. Nenhum menu nem rodapé as linka; ficam no sitemap e, desde
 * 06/11/2026, nos guias de bairro da mesma cidade (ver recortesDaCidade): só com
 * o sitemap, o Google não tinha caminho até elas a partir da home. Recorte novo
 * entra nesta lista; a rota, o sitemap e os guias leem daqui.
 *
 * "Apartamentos em Jundiaí" entrou em 16/11/2026 (pedido da Lotus de páginas
 * por tipo), com 20 apartamentos à venda na cidade. Terrenos (1 em Jundiaí) e
 * casas em condomínio (nenhuma gravada com esse tipo) ficaram para quando
 * houver acervo: página quase vazia é o que o Google deixa fora do índice.
 *
 * "Imóveis em Jundiaí" entrou no mesmo dia, como subpágina de Comprar: todos os
 * imóveis à venda na cidade, de qualquer tipo. É o recorte sem lista de tipos
 * (ver paginaDaCidade), e o "Jundiaí" da trilha "Comprar › Jundiaí" da página
 * do imóvel leva até ele.
 *
 * O filtro é feito no servidor, antes de o componente receber a lista: o HTML
 * já sai só com as casas, e o visitante refina dali (quartos, faixa de preço,
 * texto). Os chips da busca não servem para o recorte porque o filtro de tipo
 * compara uma palavra só, e "casas" inclui o sobrado.
 *
 * Módulo puro (o import de lib/imoveis é só de tipo), para o teste importar.
 */
import type { ImovelBusca } from './imoveis';

export type RecorteDaBusca = {
  slug: string;
  /** H1 da página e começo do <title>. */
  titulo: string;
  descricao: string;
  cidade: string;
  /**
   * Tipos do cadastro que entram, comparados sem acento e sem caixa. Sem a
   * lista, entram todos os tipos: é a página da cidade inteira.
   */
  tipos?: readonly string[];
  /**
   * Texto sobre a cidade, entre a lista e os guias de bairro. Entrou em
   * 09/12/2026 porque página com pouco texto dificilmente aparece no Google
   * (a de casas em Itupeva tinha cerca de 175 palavras). Os fatos têm fonte no
   * comentário de cada recorte; o preço não fica no texto, sai dos anúncios
   * (ver frasesDaFaixaDePreco).
   */
  sobre?: {
    titulo: string;
    paragrafos: readonly string[];
    /** Como a frase do preço chama o imóvel, no singular e no plural. */
    imovel: readonly [singular: string, plural: string];
  };
};

/** "Casas": a casa de rua, o sobrado e a casa em condomínio, com as grafias que o cadastro usa. */
const TIPOS_DE_CASA = ['Casa', 'Sobrado', 'Casa em condomínio', 'Casa de condomínio', 'Casa térrea'] as const;

// A ordem é a dos links nos guias de bairro: a página da cidade vem antes dos tipos.
export const RECORTES_DA_BUSCA: readonly RecorteDaBusca[] = [
  {
    slug: 'imoveis-em-jundiai',
    titulo: 'Imóveis à venda em Jundiaí',
    descricao:
      'Imóveis à venda em Jundiaí na vitrine da Lotus Brokers: apartamentos, casas e terrenos, com fotos, valores e atendimento de quem conhece o bairro.',
    cidade: 'Jundiaí',
  },
  {
    slug: 'casas-em-jundiai',
    titulo: 'Casas à venda em Jundiaí',
    descricao:
      'Casas e sobrados à venda em Jundiaí na vitrine da Lotus Brokers, com fotos, valores e atendimento de quem conhece o bairro.',
    cidade: 'Jundiaí',
    tipos: TIPOS_DE_CASA,
  },
  {
    slug: 'apartamentos-em-jundiai',
    titulo: 'Apartamentos à venda em Jundiaí',
    descricao:
      'Apartamentos à venda em Jundiaí na vitrine da Lotus Brokers, com fotos, valores e atendimento de quem conhece o bairro.',
    cidade: 'Jundiaí',
    tipos: ['Apartamento', 'Cobertura'],
  },
  {
    slug: 'casas-em-itupeva',
    titulo: 'Casas à venda em Itupeva',
    descricao:
      'Casas e sobrados à venda em Itupeva na vitrine da Lotus Brokers, com fotos, valores e atendimento de quem conhece o bairro.',
    cidade: 'Itupeva',
    tipos: TIPOS_DE_CASA,
    // Fontes, conferidas em 09/12/2026:
    //  - população: IBGE, Censo 2022 (SIDRA, tabela 4709) e estimativa de 2026
    //    (tabela 6579)
    //  - distrito de Jundiaí até virar município, instalado em 1965:
    //    itupeva.sp.gov.br/itupeva/historico
    //  - Região Metropolitana de Jundiaí: Lei Complementar estadual 1.362/2021, art. 3º
    //  - divisas, 60 km da Marginal Tietê e rodovias que cortam o município:
    //    itupeva.sp.gov.br/itupeva/dados-gerais e /itupeva/como-chegar
    //  - cerca de 20 km de carro entre os centros: rota do OpenStreetMap (21,7 km)
    //    e calculadora de rotas (19,3 km)
    //  - casas e apartamentos: IBGE, Censo 2022 (SIDRA, tabela 6326). Itupeva:
    //    casa 83,17% + casa de vila ou em condomínio 6,30%; apartamento 10,16%.
    //    Jundiaí: 64,33% + 4,93%; apartamento 30,57%.
    //  - bairros: os guias publicados em lib/bairros.ts
    sobre: {
      titulo: 'Morar em Itupeva',
      paragrafos: [
        'Itupeva faz divisa com Jundiaí e com Campinas, e o centro da cidade fica a cerca de 60 km da Marginal Tietê, em São Paulo. Foi distrito de Jundiaí até se tornar município, instalado em 1965, e hoje faz parte da Região Metropolitana de Jundiaí. Segundo o Censo 2022 do IBGE, tinha 70.616 moradores; a estimativa do instituto para 2026 é de 75.776.',
        'A Rodovia dos Bandeirantes (SP-348), a Dom Gabriel Paulino Bueno Couto (SP-300) e a Miguel Melhado Campos (SP-324) cortam o município, e quem vem da capital também pode seguir pela Anhanguera (SP-330) até a Dom Gabriel. Do centro de Itupeva ao de Jundiaí são cerca de 20 km de carro.',
        'É uma cidade de casas. No Censo 2022, 89% dos domicílios ocupados de Itupeva eram casas, contando as de vila e as de condomínio; em Jundiaí, eram 69%. Os apartamentos eram 10% dos lares, contra 31% em Jundiaí.',
        'Os bairros têm perfis bem diferentes. O Centro reúne a maior parte do comércio e a rodoviária, ao longo das avenidas Brasil e Itália. O Jardim Primavera é residencial e fica perto do Centro, com casas térreas, sobrados e terrenos amplos. O Residencial São Venâncio é um dos loteamentos fechados de maior destaque da cidade, e a Nova Monte Serrat, uma localidade popular, está em desenvolvimento constante. Os guias desses bairros estão logo abaixo.',
        'Na escolha, a primeira decisão costuma ser entre a casa de rua e a casa em condomínio fechado. A casa de rua não paga condomínio e dá mais liberdade para reformar e ampliar. No condomínio, entram na conta a portaria, as áreas comuns, a taxa mensal e as regras de construção do loteamento. Nos dois casos, vale comparar o terreno e a área construída, as vagas, a posição do sol e a documentação, com a matrícula atualizada e o habite-se.',
        'A Lotus atende em Jundiaí e em Itupeva. Se a casa que você procura ainda não está na lista acima, conte pelo WhatsApp o bairro, o tamanho e a faixa de preço que tem em mente, e um especialista da Lotus avisa quando aparecer uma opção.',
      ],
      imovel: ['casa', 'casas'],
    },
  },
];

const reais = (valor: number) => `R$ ${Math.round(valor).toLocaleString('pt-BR')}`;

/**
 * A frase da faixa de preço, com os imóveis que a própria página mostra: a
 * fonte é a vitrine, e o número acompanha o acervo sem ninguém lembrar de
 * trocar o texto. Imóvel sem preço não entra; sem nenhum com preço, não há
 * frase.
 */
export function frasesDaFaixaDePreco(
  precos: readonly number[],
  cidade: string,
  [singular, plural]: readonly [string, string],
): string | null {
  const validos = precos.filter((p) => Number.isFinite(p) && p > 0);
  if (validos.length === 0) return null;
  const menor = Math.min(...validos);
  const maior = Math.max(...validos);
  if (validos.length === 1) {
    return `Hoje a vitrine da Lotus tem 1 ${singular} à venda em ${cidade} com preço anunciado: ${reais(menor)}. O valor é o do anúncio desta página e muda com o acervo.`;
  }
  const faixa = menor === maior ? `a ${reais(menor)} cada` : `de ${reais(menor)} a ${reais(maior)}`;
  return `Hoje a vitrine da Lotus tem ${validos.length} ${plural} à venda em ${cidade} com preço anunciado, ${faixa}. Os valores são os dos anúncios desta página e mudam com o acervo.`;
}

export function recorteDaBusca(slug: string): RecorteDaBusca | undefined {
  return RECORTES_DA_BUSCA.find((r) => r.slug === slug);
}

const normalizar = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Os recortes da cidade de um guia de bairro, na ordem da lista, comparando sem acento nem caixa. */
export function recortesDaCidade(cidade: string | null | undefined): RecorteDaBusca[] {
  if (!cidade?.trim()) return [];
  const alvo = normalizar(cidade);
  return RECORTES_DA_BUSCA.filter((r) => normalizar(r.cidade) === alvo);
}

/** A página com todos os imóveis à venda da cidade (o recorte sem lista de tipos), se houver. */
export function paginaDaCidade(cidade: string | null | undefined): RecorteDaBusca | undefined {
  return recortesDaCidade(cidade).find((r) => !r.tipos);
}

/** Os imóveis à venda do recorte: da mesma cidade e, quando há lista, do tipo; sem acento nem caixa. */
export function imoveisDoRecorte<T extends Pick<ImovelBusca, 'fin' | 'type' | 'city'>>(
  imoveis: readonly T[],
  recorte: RecorteDaBusca,
): T[] {
  const tipos = recorte.tipos ? new Set(recorte.tipos.map(normalizar)) : null;
  const cidade = normalizar(recorte.cidade);
  return imoveis.filter(
    (im) => im.fin === 'comprar' && (!tipos || tipos.has(normalizar(im.type))) && normalizar(im.city) === cidade,
  );
}
