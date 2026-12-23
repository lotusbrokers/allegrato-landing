/**
 * Guias de bairro — fonte única do conteúdo editorial de /lotus-bairro.
 *
 * Bairro não é dado transacional (não vive no Supabase); é conteúdo de guia.
 * Aqui fica o texto de cada bairro: conteúdo real enviado pela Lotus ou, nos
 * seis guias de 23/12/2026, escrito a partir das fontes citadas em cada um.
 * Nada aqui é estimado ou preenchido "para completar a página": campo sem
 * informação fica vazio e a seção correspondente some (ver `dados`).
 *
 * Os imóveis de cada bairro NÃO ficam aqui: vêm do banco, filtrados por bairro
 * (ver getImoveisPorBairro em lib/imoveis.ts).
 *
 * O índice (/lotus-bairro) agrupa por `cidade` sozinho, na ordem em que as
 * cidades aparecem no array BAIRROS. Para publicar uma cidade nova basta somar
 * os bairros dela aqui.
 */
import { bairroDoGuia } from './bairros-taxonomia';
import { girar } from './girar';
import type { VideoDoBairroCadastro } from './video-bairro';

export type BairroFaq = { q: string; a: string };
export type BairroGuideItem = { num: string; title: string; text: string };
export type BairroStat = { value: string; label: string };
export type BairroDado = {
  value: string;
  count: number;
  prefix?: string;
  suffix?: string;
  sep?: boolean;
  label: string;
};

export type Bairro = {
  slug: string;
  nome: string;
  cidade: string;
  /** Chamada curta do hero. */
  tagline: string;
  /** Imagem do hero (caminho em public/ ou URL). '' cai no gradiente. */
  heroImg: string;
  /** 4 mini-stats do topo. */
  stats: BairroStat[];
  /** Parágrafo de resumo (bloco "Em resumo"). */
  tldr: string;
  /** Guia (6 blocos numerados). */
  guide: BairroGuideItem[];
  /** Dados de mercado (contador animado). */
  dados: BairroDado[];
  /** Tipologias mais comuns (chips). */
  tipologias: string[];
  /** FAQ do bairro. */
  faq: BairroFaq[];
  /** Query do embed do Google Maps (ex "Eloy Chaves, Jundiaí, SP"). */
  mapQuery: string;
  /** Conteúdo real preenchido? (false = placeholders a revisar). */
  publicado: boolean;
  /**
   * Vídeo "Morar em <bairro>, <cidade>" no YouTube (lib/video-bairro.ts). Sem
   * ele a seção não aparece: só preencher quando o vídeo estiver publicado.
   */
  video?: VideoDoBairroCadastro;
};

// Eloy Chaves — conteúdo real (portado do componente original).
const eloyChaves: Bairro = {
  slug: 'eloy-chaves',
  nome: 'Eloy Chaves',
  cidade: 'Jundiaí',
  tagline:
    'Na zona oeste de Jundiaí, o Parque Residencial Eloy Chaves equilibra tranquilidade residencial, infraestrutura completa e a Serra do Japi ao lado.',
  // Foto própria do bairro. Antes apontava para /gran-ville-santo-angelo/,
  // emprestando um render de landing — mexer naquela pasta trocaria a imagem
  // aqui sem aviso. Fotos de bairro agora vivem em /public/bairros/.
  heroImg: '/bairros/eloy-chaves.jpg',
  stats: [
    { value: 'Famílias', label: 'perfil predominante' },
    { value: '~12 min', label: 'até o centro de Jundiaí' },
    { value: '~10 min', label: 'até a Serra do Japi' },
  ],
  tldr:
    'O Parque Residencial Eloy Chaves, na zona oeste de Jundiaí, é um dos bairros mais desejados da cidade para quem busca qualidade de vida, segurança, infraestrutura completa e contato com a natureza. Com origem ligada à antiga Fazenda Ermida, cresceu de forma planejada e se consolidou como uma região valorizada, de forte perfil familiar e grande potencial imobiliário.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O Eloy Chaves se destaca pelo equilíbrio entre tranquilidade residencial e praticidade urbana. É um bairro de perfil familiar, com ruas arborizadas e rotina calma, mas com tudo o que o dia a dia pede a poucos minutos.' },
    { num: '2', title: 'História e formação', text: 'A origem do bairro está ligada à antiga Fazenda Ermida. A partir dela, a região cresceu de forma planejada e se consolidou como uma das áreas mais valorizadas de Jundiaí, com grande potencial imobiliário.' },
    { num: '3', title: 'Comércio e serviços', text: 'O bairro oferece uma ampla rede de comércios e serviços: supermercados, farmácias, escolas, academias, restaurantes, agências bancárias e comércio diversificado, tudo dentro da própria região.' },
    { num: '4', title: 'Transporte e acessos', text: 'Com fácil acesso às Rodovias Anhanguera e Bandeirantes, é uma excelente opção para quem se desloca diariamente para outras regiões de Jundiaí, Campinas ou São Paulo.' },
    { num: '5', title: 'Lazer e natureza', text: 'Um grande diferencial é a proximidade com a Serra do Japi e com o Parque Botânico Eloy Chaves, que oferecem lazer ao ar livre, caminhadas, trilhas e descanso em meio ao verde.' },
    { num: '6', title: 'Condomínios e perfil imobiliário', text: 'A região abriga condomínios residenciais reconhecidos pela segurança e pela qualidade de vida. Para quem busca morar bem ou investir numa região sólida e em constante valorização, é uma das escolhas mais completas da cidade.' },
  ],
  // O m² de compra e de locação, a valorização em 12 meses e o tempo médio de
  // venda saíram em 21/12/2026, com o m² do topo e as faixas de preço do FAQ:
  // nenhum tinha fonte (roteiro de SEO de dez/2026, tarefa 7). Com o array
  // vazio a seção de números não aparece; só voltam com a fonte e a data.
  dados: [],
  tipologias: ['Casa térrea', 'Casa em condomínio', 'Sobrado', 'Apartamento 3 dorms'],
  faq: [
    { q: 'Eloy Chaves é um bom bairro para famílias?', a: 'É um dos mais procurados por famílias em Jundiaí: ruas arborizadas e tranquilas, boas escolas a poucos minutos, comércio de bairro no dia a dia e a Serra do Japi e parques por perto.' },
    { q: 'Quanto custa morar em Eloy Chaves?', a: 'Depende do tipo de imóvel, do tamanho, do estado e da rua. Para ver preços reais, veja os imóveis à venda no bairro; para saber quanto vale um imóvel específico, a gente faz a avaliação sem custo.' },
    { q: 'Quais condomínios existem em Eloy Chaves?', a: 'A região concentra condomínios de casas e loteamentos fechados, além de ruas residenciais abertas. Fale com a gente que indicamos o melhor para o seu perfil.' },
    { q: 'Eloy Chaves é seguro?', a: 'É percebido como um dos bairros mais tranquilos de Jundiaí, com forte presença residencial e ruas movimentadas por moradores. Como em qualquer lugar, varia por trecho, a gente te orienta com honestidade.' },
  ],
  mapQuery: 'Eloy Chaves, Jundiaí, SP',
  publicado: true,
};

// Vianelo Bonfiglioli — conteúdo real.
const vianeloBonfiglioli: Bairro = {
  slug: 'vianelo-bonfiglioli',
  nome: 'Vianelo Bonfiglioli',
  cidade: 'Jundiaí',
  tagline:
    'Numa região central de Jundiaí, um dos bairros mais tradicionais da cidade, infraestrutura consolidada, mobilidade privilegiada e ampla oferta de serviços.',
  heroImg: '/bairros/vianelo-bonfiglioli.jpg',
  stats: [
    { value: 'Central', label: 'localização' },
    { value: 'Misto', label: 'perfil predominante' },
    { value: 'Anos 1940', label: 'início do desenvolvimento' },
  ],
  tldr:
    'O Vianelo Bonfiglioli é um dos bairros mais tradicionais e estratégicos de Jundiaí. Formado pela união entre o Vianelo e o Jardim Bonfiglioli, combina perfil residencial e comercial de forma equilibrada, com infraestrutura consolidada, forte rede de saúde no entorno e acesso fácil às principais vias da cidade.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O bairro combina características residenciais e comerciais de forma equilibrada. Está numa região central da cidade e reúne infraestrutura consolidada, excelente mobilidade urbana e uma ampla oferta de serviços.' },
    { num: '2', title: 'História e formação', text: 'Formado pela união entre o Vianelo e o Jardim Bonfiglioli, o bairro tem forte identidade histórica e urbana. Seu desenvolvimento ganhou força a partir da década de 1940, impulsionado pelo crescimento industrial da cidade e pela presença da antiga fábrica da CICA, ligada à tradicional família Bonfiglioli.' },
    { num: '3', title: 'Comércio e serviços', text: 'A infraestrutura é um dos grandes pontos fortes da região: supermercados, farmácias, bancos, lotéricas, lojas, autopeças, concessionárias, escolas, restaurantes e serviços variados.' },
    { num: '4', title: 'Saúde', text: 'A região se destaca pela proximidade com hospitais importantes, como o Hospital Universitário, o Hospital Sobam e o Hospital Pitangueiras, além de UBS e clínicas especializadas.' },
    { num: '5', title: 'Transporte e acessos', text: 'A mobilidade é privilegiada, com fácil acesso à Rodovia Anhanguera, à Avenida Nove de Julho, à Avenida Dr. Odil Campos de Sáes, à Rua Messina e ao Terminal Rodoviário de Jundiaí.' },
    { num: '6', title: 'Perfil imobiliário', text: 'Na região é possível encontrar casas tradicionais, edifícios residenciais, condomínios, apartamentos modernos e imóveis com perfil familiar e urbano, uma variedade que atende objetivos diferentes de moradia e investimento.' },
  ],
  // Sem dados de mercado informados: a seção de números não é exibida enquanto
  // o array estiver vazio (ver LotusBairro). Preencher só com dado real.
  dados: [],
  tipologias: ['Casa tradicional', 'Apartamento', 'Condomínio', 'Edifício residencial'],
  faq: [
    { q: 'Onde fica o Vianelo Bonfiglioli?', a: 'Numa região central de Jundiaí, com acesso fácil à Rodovia Anhanguera, à Avenida Nove de Julho, à Avenida Dr. Odil Campos de Sáes, à Rua Messina e ao Terminal Rodoviário.' },
    { q: 'Que tipos de imóvel existem no bairro?', a: 'Casas tradicionais, edifícios residenciais, condomínios e apartamentos modernos, com perfil familiar e urbano.' },
    { q: 'Como é a infraestrutura de saúde da região?', a: 'É um dos pontos fortes: o bairro fica próximo do Hospital Universitário, do Hospital Sobam e do Hospital Pitangueiras, além de UBS e clínicas especializadas.' },
  ],
  mapQuery: 'Vianelo, Jundiaí, SP',
  publicado: true,
};

// Medeiros — conteúdo real.
const medeiros: Bairro = {
  slug: 'medeiros',
  nome: 'Medeiros',
  cidade: 'Jundiaí',
  tagline:
    'Na região oeste de Jundiaí, um bairro em crescimento constante, ambiente calmo e arborizado, próximo à Serra do Japi, com forte potencial de valorização.',
  heroImg: '/bairros/medeiros.jpg',
  stats: [
    { value: 'Oeste', label: 'região de Jundiaí' },
    { value: 'Famílias e casais', label: 'perfil predominante' },
    { value: 'Em expansão', label: 'infraestrutura' },
  ],
  tldr:
    'O Medeiros é um bairro em constante crescimento na região oeste de Jundiaí, procurado por quem busca tranquilidade, natureza e valorização imobiliária. Nos últimos anos recebeu diversos condomínios fechados e empreendimentos residenciais voltados para segurança, lazer e conforto.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'A região se destaca pelo ambiente calmo, arborizado e próximo à Serra do Japi, atraindo famílias, casais e moradores que valorizam um estilo de vida mais leve e saudável.' },
    { num: '2', title: 'Condomínios e novos empreendimentos', text: 'Nos últimos anos o bairro recebeu diversos condomínios fechados e empreendimentos residenciais voltados para segurança, lazer e conforto, fortalecendo seu perfil de região planejada e promissora.' },
    { num: '3', title: 'Comércio e serviços', text: 'Apesar do perfil residencial, o bairro conta com comércios e serviços essenciais: mercearias, farmácias, escolas, academias, restaurantes e o Mini Shopping Sarapiranga, que oferece conveniência para o dia a dia.' },
    { num: '4', title: 'Transporte e acessos', text: 'Localização estratégica, com fácil acesso às Rodovias Anhanguera e Bandeirantes e conexão com cidades vizinhas como Itupeva, Louveira e Campinas. As avenidas Reynaldo Porcari e Juvenal Arantes facilitam o deslocamento interno e o acesso a outras regiões de Jundiaí.' },
    { num: '5', title: 'Lazer e natureza', text: 'A proximidade com a Serra do Japi é um dos grandes atrativos, somada ao ambiente arborizado do próprio bairro, o que sustenta o estilo de vida mais tranquilo que atrai seus moradores.' },
    { num: '6', title: 'Potencial de valorização', text: 'Com qualidade de vida, infraestrutura em expansão e forte potencial de valorização, o Medeiros é uma excelente opção tanto para morar quanto para investir em Jundiaí.' },
  ],
  dados: [],
  tipologias: ['Casa em condomínio', 'Casa térrea', 'Apartamento', 'Terreno'],
  faq: [
    { q: 'Onde fica o Medeiros?', a: 'Na região oeste de Jundiaí, com acesso fácil às Rodovias Anhanguera e Bandeirantes e conexão com Itupeva, Louveira e Campinas.' },
    { q: 'O Medeiros é bom para famílias?', a: 'Sim. O ambiente calmo e arborizado, a proximidade com a Serra do Japi e a oferta de condomínios fechados com lazer atraem especialmente famílias e casais.' },
    { q: 'Vale a pena investir no Medeiros?', a: 'O bairro reúne infraestrutura em expansão, novos empreendimentos e forte potencial de valorização, fatores que o tornam atrativo para investimento.' },
  ],
  mapQuery: 'Medeiros, Jundiaí, SP',
  publicado: true,
};

// Caxambu — conteúdo real.
const caxambu: Bairro = {
  slug: 'caxambu',
  nome: 'Caxambu',
  cidade: 'Jundiaí',
  tagline:
    'Na região norte de Jundiaí, herança italiana, produção de uvas e paisagens rurais a cerca de 15 minutos do centro.',
  heroImg: '/bairros/caxambu.jpg',
  stats: [
    { value: 'Norte', label: 'região de Jundiaí' },
    { value: '~15 min', label: 'até o centro de Jundiaí' },
    { value: 'Rota da Uva', label: 'roteiro turístico' },
  ],
  tldr:
    'O Caxambu é um dos bairros mais tradicionais e charmosos de Jundiaí, na região norte da cidade. É conhecido pela herança italiana, pelas paisagens rurais, pela produção de uvas e por integrar a Rota da Uva, mantendo atmosfera tranquila mesmo perto das áreas urbanas.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Mesmo próximo às áreas urbanas, o Caxambu mantém uma atmosfera tranquila e acolhedora, ideal para quem busca contato com a natureza, mais privacidade e qualidade de vida.' },
    { num: '2', title: 'História e identidade', text: 'A história do bairro está diretamente ligada à imigração italiana e à tradição vitivinícola de Jundiaí. A região foi uma das pioneiras na produção de uvas e ainda hoje mantém viva essa identidade por meio de vinícolas, adegas, restaurantes típicos e propriedades rurais.' },
    { num: '3', title: 'Rota da Uva e turismo', text: 'O Caxambu integra a conhecida Rota da Uva, um dos principais roteiros turísticos da cidade, reunindo experiências gastronômicas, turismo rural, produção artesanal e paisagens que preservam o charme do interior.' },
    { num: '4', title: 'Comércio e serviços', text: 'A infraestrutura da região vem se desenvolvendo constantemente, com supermercados, padarias, farmácias, postos de combustível, restaurantes, comércios locais, serviços essenciais e instituições de ensino.' },
    { num: '5', title: 'Transporte e acessos', text: 'Com acesso facilitado pela Avenida Humberto Cereser e pela Avenida José Mezzalira, o bairro fica a aproximadamente 15 minutos do centro de Jundiaí.' },
    { num: '6', title: 'Para quem é', text: 'Para quem deseja morar ou investir em uma região com identidade cultural, natureza e valorização imobiliária, o Caxambu é uma das opções mais autênticas da cidade.' },
  ],
  dados: [],
  tipologias: ['Chácara', 'Casa térrea', 'Terreno', 'Casa em condomínio'],
  faq: [
    { q: 'Onde fica o Caxambu?', a: 'Na região norte de Jundiaí, com acesso pela Avenida Humberto Cereser e pela Avenida José Mezzalira, a aproximadamente 15 minutos do centro.' },
    { q: 'O que é a Rota da Uva?', a: 'É um dos principais roteiros turísticos de Jundiaí, do qual o Caxambu faz parte. Reúne vinícolas, adegas, restaurantes típicos, produção artesanal e turismo rural.' },
    { q: 'O Caxambu tem comércio no dia a dia?', a: 'Sim. A região conta com supermercados, padarias, farmácias, postos de combustível, restaurantes, comércios locais e instituições de ensino.' },
  ],
  mapQuery: 'Caxambu, Jundiaí, SP',
  publicado: true,
};

/* ---------------------------------------------------------------------------
 * ITUPEVA
 *
 * Conteúdo enviado pela Lotus em 17/08/2026, uma descrição curta por bairro.
 * Os guias saíram só do que veio nessa descrição, por isso têm 3 blocos e não
 * 6 como os de Jundiaí. Ao receber mais texto, é só somar blocos ao `guide`.
 *
 * `dados: []` em todos: não houve número de mercado informado, e sem isso a
 * seção "Transparência de mercado" (e as tipologias, que moram dentro dela)
 * não é exibida. Preencher só com dado real.
 *
 * Os três têm foto própria em /public/bairros/. Se um bairro novo entrar sem
 * foto, heroImg vazio cai no gradiente do template, que é melhor do que
 * emprestar imagem de outro bairro.
 *
 * Jardim Brasil e Parque das Laranjeiras entraram nesta lista no commit 26986f6
 * e foram retirados a pedido da Lotus no mesmo dia, 17/08/2026. Ficaram no ar
 * cerca de vinte minutos. Nenhum link do site aponta para eles (o índice é
 * gerado a partir deste arquivo), então some tudo junto.
 *
 * Cuidado ao conferir: /lotus-bairro/<slug-inexistente> devolve 200 com a
 * página de "não encontrado", e não 404. Vale para qualquer slug desconhecido,
 * não só para estes dois — é um soft 404 que a rota já tinha antes. O
 * generateMetadata marca robots noindex nesse caso, então não indexa, mas o
 * status continua errado. Corrigir é assunto de app/lotus-bairro/[slug].
 * ------------------------------------------------------------------------- */

// `centro-itupeva` e não `centro`: Jundiaí também tem um Centro, e o slug é a
// URL pública — colidir depois obrigaria a redirecionar.
const centroItupeva: Bairro = {
  slug: 'centro-itupeva',
  nome: 'Centro',
  cidade: 'Itupeva',
  tagline:
    'O centro de Itupeva concentra a maior parte do comércio da cidade e a rodoviária, cortado por vias como a Avenida Brasil e a Avenida Itália.',
  heroImg: '/bairros/centro-itupeva.jpg',
  stats: [
    { value: 'Central', label: 'localização' },
    { value: 'Comércio', label: 'perfil predominante' },
    { value: 'Rodoviária', label: 'transporte no bairro' },
  ],
  tldr:
    'O Centro é onde Itupeva se concentra. Reúne a maior parte do comércio da cidade e a rodoviária, e é cortado por vias importantes como a Avenida Brasil e a Avenida Itália. É o ponto de referência tanto para quem chega à cidade quanto para quem resolve o dia a dia por perto.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Morar no Centro é ter a cidade resolvida por perto: é a região que concentra a maior parte do comércio de Itupeva, o que coloca o dia a dia a uma distância curta.' },
    { num: '2', title: 'Comércio e serviços', text: 'A maior parte do comércio da cidade está aqui, o que faz do bairro a referência de quem precisa resolver compras e serviços sem se deslocar.' },
    { num: '3', title: 'Transporte e acessos', text: 'A rodoviária de Itupeva fica no bairro, e a circulação se dá por vias importantes como a Avenida Brasil e a Avenida Itália.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O que tem no Centro de Itupeva?', a: 'O bairro concentra a maior parte do comércio da cidade e abriga a rodoviária.' },
    { q: 'Quais são as principais vias do Centro?', a: 'A Avenida Brasil e a Avenida Itália são as vias mais importantes da região.' },
  ],
  mapQuery: 'Centro, Itupeva, SP',
  publicado: true,
};

const novaMonteSerrat: Bairro = {
  slug: 'nova-monte-serrat',
  nome: 'Nova Monte Serrat',
  cidade: 'Itupeva',
  tagline:
    'Localidade popular de Itupeva em desenvolvimento constante, com fácil acesso aos bairros vizinhos e boa opção para investimento imobiliário.',
  heroImg: '/bairros/nova-monte-serrat.jpg',
  stats: [
    { value: 'Em desenvolvimento', label: 'momento do bairro' },
    { value: 'Popular', label: 'perfil predominante' },
    { value: 'Investimento', label: 'procura' },
  ],
  tldr:
    'A Nova Monte Serrat é uma localidade popular de Itupeva em desenvolvimento constante. O acesso fácil aos bairros vizinhos e o crescimento contínuo fazem dela uma boa opção para quem pensa em investimento imobiliário.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'É uma localidade popular, em desenvolvimento constante, com a rotina apoiada na conexão fácil com os bairros vizinhos.' },
    { num: '2', title: 'Transporte e acessos', text: 'O acesso aos bairros vizinhos é fácil, o que ajuda tanto no deslocamento diário quanto na integração com o restante da cidade.' },
    { num: '3', title: 'Perfil de investimento', text: 'O desenvolvimento constante da região faz dela uma boa opção de investimento imobiliário em Itupeva.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Vale a pena investir na Nova Monte Serrat?', a: 'É uma localidade em desenvolvimento constante e com acesso fácil aos bairros vizinhos, fatores que a tornam uma boa opção de investimento imobiliário.' },
    { q: 'Como é o perfil da Nova Monte Serrat?', a: 'É uma localidade popular de Itupeva, em crescimento contínuo.' },
  ],
  mapQuery: 'Nova Monte Serrat, Itupeva, SP',
  publicado: true,
};

const residencialSaoVenancio: Bairro = {
  slug: 'residencial-sao-venancio',
  nome: 'Residencial São Venâncio',
  cidade: 'Itupeva',
  tagline:
    'Um dos loteamentos de maior destaque de Itupeva, muito procurado por quem quer morar em condomínio fechado com infraestrutura moderna.',
  heroImg: '/bairros/residencial-sao-venancio.jpg',
  stats: [
    { value: 'Condomínio fechado', label: 'formato' },
    { value: 'Loteamento', label: 'tipo' },
    { value: 'Infraestrutura moderna', label: 'diferencial' },
  ],
  tldr:
    'O Residencial São Venâncio é um dos empreendimentos e loteamentos de maior destaque de Itupeva. É muito buscado por quem deseja morar em condomínio fechado, com a infraestrutura moderna que a região oferece.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'A proposta é morar em condomínio fechado, com a segurança e a organização que esse formato oferece.' },
    { num: '2', title: 'Destaque na cidade', text: 'É um dos empreendimentos e loteamentos de maior destaque de Itupeva, o que se traduz em procura constante.' },
    { num: '3', title: 'Infraestrutura', text: 'A infraestrutura moderna é o diferencial mais citado por quem busca a região.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Residencial São Venâncio é condomínio fechado?', a: 'Sim. É um dos loteamentos de maior destaque de Itupeva, buscado justamente por quem quer morar em condomínio fechado.' },
    { q: 'Qual o diferencial do Residencial São Venâncio?', a: 'A infraestrutura moderna somada ao formato de condomínio fechado, num dos empreendimentos de maior destaque da cidade.' },
  ],
  mapQuery: 'Residencial São Venâncio, Itupeva, SP',
  publicado: true,
};

/* ---------------------------------------------------------------------------
 * VILA RIO BRANCO — guia escrito em 19/11/2026
 *
 * Texto enviado pela Lotus em 19/11/2026, o mesmo do artigo
 * /lotus-blog/vila-rio-branco-jundiai, reorganizado nos blocos do template.
 * Conferido na ficha "Conheça seu bairro – Região Norte – Vila Rio Branco", da
 * Unidade de Gestão de Planejamento Urbano e Meio Ambiente da Prefeitura de
 * Jundiaí (2021), que a Lotus mandou junto:
 *  - uso do solo pelo Cadastro Imobiliário de 2021: 92,8% residencial e 7%
 *    comercial;
 *  - IBGE: a ficha traz a população de 2000 e de 2010. Desde 23/12/2026 o guia
 *    usa a do Censo 2022 ("Agregados por bairros"): 6.996 moradores, sendo
 *    3.768 mulheres e 3.228 homens;
 *  - a história: ferrovias no século XIX, "Bairro das Cabras", Avenida Itatiba
 *    como estrada de boiada, Matadouro Municipal nos anos 1940, viadutos e
 *    Rodovia Constâncio Cintra nos anos 1950;
 *  - a lista de loteamentos. A ficha traz a lista completa; o texto da Lotus
 *    cita nove, "entre eles". O "Jd. Banúbio" da ficha é erro de digitação:
 *    Correios e IBGE dizem Jardim Danúbio.
 *
 * Sem dado de mercado (preço do m², tempo de venda), `dados` e `tipologias`
 * ficam vazios e a seção de números não aparece. Também ficou de fora tempo
 * até o centro ou "fácil acesso" a rodovias: a ficha não fala disso.
 * ------------------------------------------------------------------------- */
const vilaRioBranco: Bairro = {
  slug: 'vila-rio-branco',
  nome: 'Vila Rio Branco',
  cidade: 'Jundiaí',
  tagline:
    'Na Região Norte de Jundiaí, um bairro tradicional e residencial que nasceu com as ferrovias e tem o Maxi Shopping entre suas referências.',
  heroImg: '/bairros/vila-rio-branco.jpg',
  stats: [
    { value: 'Região Norte', label: 'localização em Jundiaí' },
    { value: '92,8%', label: 'uso residencial do solo (2021)' },
    { value: '6.996', label: 'moradores no Censo de 2022' },
    { value: 'Século XIX', label: 'origem, com as ferrovias' },
  ],
  tldr:
    'A Vila Rio Branco fica na Região Norte de Jundiaí e é um dos bairros tradicionais da cidade. Cresceu com as ferrovias, ainda no século XIX, e hoje tem perfil predominantemente residencial: 92,8% do uso do solo, segundo o levantamento da Prefeitura com dados cadastrais de 2021. Entre as referências do bairro estão o Maxi Shopping Jundiaí, a Praça Maestro João da Silva e o CECE José Pedro Raymundo.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'É um bairro de perfil residencial, com uma identidade construída ao longo de décadas. No levantamento da Prefeitura com dados cadastrais de 2021, o uso residencial representa 92,8% do solo e o comercial, 7%.' },
    { num: '2', title: 'História e formação', text: 'O crescimento da Vila Rio Branco está ligado às ferrovias, no século XIX: a construção das linhas gerou empregos e atraiu moradores. Por muitos anos o lugar foi conhecido como "Bairro das Cabras", pelo grande número de criadores, e a Avenida Itatiba era estrada de boiada. O Matadouro Municipal chegou na década de 1940; nos anos 1950, os viadutos Joaquim Candelário e General Euclides de Oliveira Figueiredo e a Rodovia Constâncio Cintra intensificaram a urbanização.' },
    { num: '3', title: 'Loteamentos e vilas', text: 'O bairro reúne o Jardim Rio Branco, o Jardim Carlos Gomes, o Jardim Danúbio, o Jardim Liberdade, o Jardim Marcos Leite, a Vila Rio Branco, a Vila Liberdade, a Vila Margarida, a Vila Palma, a Vila Carlos W. Muller, a Vila Savieto e o Loteamento Vistas Jundiaí.' },
    { num: '4', title: 'Comércio e serviços', text: 'O Maxi Shopping Jundiaí é a principal referência comercial da região, com lojas, alimentação, serviços e opções de entretenimento.' },
    { num: '5', title: 'Lazer e espaços públicos', text: 'A Praça Maestro João da Silva é espaço de convivência e lazer, e o CECE José Pedro Raymundo, complexo educacional, cultural e esportivo, oferece estrutura para atividades esportivas e de lazer.' },
    { num: '6', title: 'Quem mora aqui', text: 'O Censo de 2022 contou 6.996 moradores no bairro, 53,9% mulheres e 46,1% homens, numa população com crianças, jovens, adultos e idosos.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Onde fica a Vila Rio Branco?', a: 'Na Região Norte de Jundiaí. O bairro reúne loteamentos como o Jardim Rio Branco, o Jardim Carlos Gomes, o Jardim Liberdade, a Vila Liberdade e a Vila Margarida.' },
    { q: 'A Vila Rio Branco é um bairro residencial?', a: 'Sim. No levantamento da Prefeitura de Jundiaí com dados cadastrais de 2021, 92,8% do uso do solo no bairro é residencial e 7%, comercial.' },
    { q: 'Por que a Vila Rio Branco já foi chamada de "Bairro das Cabras"?', a: 'Pelo grande número de criadores que viviam na região. Na mesma época, a Avenida Itatiba era uma estrada de boiada.' },
    { q: 'O que há de comércio e lazer no bairro?', a: 'O Maxi Shopping Jundiaí, com lojas, alimentação e serviços, a Praça Maestro João da Silva e o CECE José Pedro Raymundo, complexo educacional, cultural e esportivo.' },
  ],
  mapQuery: 'Vila Rio Branco, Jundiaí, SP',
  publicado: true,
};

/* ---------------------------------------------------------------------------
 * JUNDIAÍ — seis guias escritos em 23/12/2026
 *
 * Malota, Anhangabaú e Centro não tinham página. Jardim Messina, Jardim
 * Pacaembu e Jardim Colonial existiam desde agosto sem texto, com noindex.
 *
 * Só entrou o que tem fonte. As que valem para os seis:
 *  - ficha "Conheça seu Bairro", da Unidade de Gestão de Planejamento Urbano e
 *    Meio Ambiente da Prefeitura (2021): região, loteamentos, uso do solo e
 *    história. https://jundiai.sp.gov.br/conhecaseubairro/?bairro=<número>
 *  - IBGE, Censo 2022, "Agregados por bairros": moradores, área e quantas
 *    moradias são casa ou apartamento;
 *  - IBGE, Cadastro Nacional de Endereços do Censo 2022, cruzado com o mapa
 *    oficial dos 73 bairros: endereços de comércio e serviços, de saúde e de
 *    ensino, e a contagem por rua. É retrato de 2022, por isso o ano aparece no
 *    texto. A soma por bairro bate com a tabela oficial (diferença de até 2%);
 *  - itinerários e tabelas do SITU (transporte coletivo), com a data de
 *    vigência; feiras, escolas, saúde e esportes nas páginas da Prefeitura;
 *    escolas estaduais em dados.educacao.sp.gov.br;
 *  - distância: em linha reta, medida entre os endereços do IBGE e os pontos do
 *    OpenStreetMap. Não é tempo de carro, e o texto diz "em linha reta".
 *
 * Preço do m², tempo de venda, valorização e tempo de trajeto ficaram de fora:
 * não há fonte com data. Por isso `dados` e `tipologias` estão vazios. Também
 * não há comparação entre 2010 e 2022: o contorno dos bairros mudou no meio.
 * ------------------------------------------------------------------------- */

/*
 * CENTRO DE JUNDIAÍ — ficha 109. O slug é `centro-jundiai` porque Itupeva
 * também tem guia do Centro (`centro-itupeva`); ver bairroNaFrase.
 *  - Cultura: páginas da Prefeitura sobre o Teatro Polytheama, o Solar do Barão,
 *    a Pinacoteca, o Centro das Artes, o Complexo Argos e o Espaço Expressa.
 *  - Trend e Linea Style Home: a landing e a página do condomínio neste site.
 *  - Ainda não há foto própria: sem ela a página usa o fundo verde.
 */
const centroJundiai: Bairro = {
  slug: 'centro-jundiai',
  nome: 'Centro',
  cidade: 'Jundiaí',
  tagline:
    'O Centro de Jundiaí reúne o maior comércio da cidade, hospital, teatro, museus e o Terminal Central, com apartamentos e casas no meio de tudo.',
  heroImg: '',
  stats: [
    { value: '2.809', label: 'endereços de comércio e serviços (2022)' },
    { value: '8.964', label: 'moradores no Censo de 2022' },
    { value: '57%', label: 'das moradias são apartamentos (2022)' },
    { value: 'Século XVII', label: 'origem, com os primeiros povoadores' },
  ],
  tldr:
    'O Centro é onde Jundiaí começou, no início do século XVII, e onde a cidade ainda se encontra. É o primeiro entre os 73 bairros em endereços de comércio, de saúde e de ensino, segundo o IBGE (2022). Moram aqui 8.964 pessoas, e 57% das moradias são apartamentos. No mesmo bairro ficam o Terminal Central, o Hospital São Vicente, a Catedral, o Teatro Polytheama e o Espaço Expressa.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Morar no Centro é resolver a pé o que em outros bairros pede carro. São 2.809 endereços de comércio e serviços em 2,15 km², mais que o triplo do segundo colocado, a Vila Arens. É também onde a cidade nasceu: os primeiros povoadores chegaram no início do século XVII e ergueram aqui suas casas e uma capela a Nossa Senhora do Desterro. A vila cabia em quatro ruas, a Direita, a do Meio, a Nova e a da Boa Vista. Elas continuam no lugar, com outro nome: Barão de Jundiaí, do Rosário, Senador Fonseca e Zacarias de Góes.' },
    { num: '2', title: 'Transporte e acessos', text: 'O Terminal Central fica na Rua Coronel Leme da Fonseca e é ponto de saída ou de chegada de 20 linhas de ônibus. Dali se vai direto aos terminais Vila Arens, Colônia, Cecap, Rami e Eloy Chaves e a bairros como a Malota, o Aeroporto e o Jardim Guanabara. Metade das moradias do Centro está a até 650 metros do terminal, em linha reta. A pé também se chega aos vizinhos: Vianelo, Vila Arens, Anhangabaú, Chácara Urbana, Ponte São João, Vila Municipal e Vila Rio Branco fazem divisa com o bairro.' },
    { num: '3', title: 'Comércio e serviços', text: 'De cada 100 endereços de comércio e serviços de Jundiaí, 15 ficam no Centro. As ruas com mais lojas e serviços no levantamento de 2022 são a Marechal Deodoro da Fonseca, a Rangel Pestana, a do Rosário, a Senador Fonseca, a Prudente de Moraes e a Barão de Jundiaí. Às terças, das 6h às 11h, tem feira livre na Rua Dr. Leonardo Cavalcanti. Às quintas, das 17h às 21h, tem varejão na Rua José do Patrocínio, no Complexo Argos. O Poupatempo funciona no Espaço Expressa, na Avenida União dos Ferroviários.' },
    { num: '4', title: 'Escolas e saúde', text: 'O Hospital São Vicente (Rua São Vicente de Paulo, 223) e o Pronto Atendimento Central (Rua João Lopes, 78) funcionam 24 horas, e a UBS Central fica na Rua Antônio Segre, 71. Entre as escolas públicas estão a EMEB Marcos Gasparian, de ensino fundamental, as estaduais Conde do Parnaíba e Dr. Antenor Soares Gandra, as duas na Rua Barão de Jundiaí, e a Fatec, dentro do Espaço Expressa. Ao todo, o IBGE contou 305 endereços de saúde e 60 de ensino no bairro em 2022, o maior número da cidade nos dois casos.' },
    { num: '5', title: 'Lazer e cultura', text: 'Boa parte da cultura da cidade está numa rua só. Na Barão de Jundiaí ficam o Teatro Polytheama, de 1911, com 1.124 lugares e reaberto em 1996 com projeto de Lina Bo Bardi, a Pinacoteca Diógenes Duarte Paes, o Museu Solar do Barão, numa casa dos anos 1790, e o Centro das Artes. A Biblioteca Prof. Nelson Foot funciona no Complexo Argos, uma antiga tecelagem. Já o Espaço Expressa, o antigo Complexo Fepasa, guarda o Museu dos Ferroviários e a Sala São Paulo-Minas, cinema público aberto em dezembro de 2024.' },
    { num: '6', title: 'Condomínios e perfil imobiliário', text: 'No Centro o apartamento é maioria: 2.293, contra 1.694 casas, no Censo de 2022. Vivem em média 2,2 pessoas em cada moradia, e há planta para quem mora sozinho ou a dois: o Edifício Trend, na Avenida Dr. Cavalcanti, 742, tem studios e apartamentos de 26 a 106 m². O Linea Style Home, na Rua Vigário João José Rodrigues, 480, tem portaria 24 horas, academia e salão de festas. É um endereço para quem quer descer do prédio e já estar onde precisa.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O que tem no Centro de Jundiaí?', a: 'O maior comércio da cidade, o Terminal Central, o Hospital São Vicente, a Catedral Nossa Senhora do Desterro, o Teatro Polytheama, a Pinacoteca, o Museu Solar do Barão, o Complexo Argos e o Espaço Expressa, com o Poupatempo e a Fatec.' },
    { q: 'Quais são as principais ruas de comércio do Centro?', a: 'Pelo número de endereços no levantamento do IBGE de 2022: Marechal Deodoro da Fonseca, Rangel Pestana, do Rosário, Senador Fonseca, Prudente de Moraes, Barão de Jundiaí e Vigário João José Rodrigues.' },
    { q: 'Onde fica o Terminal Central de Jundiaí?', a: 'Na Rua Coronel Leme da Fonseca, no Centro. É ponto de saída ou de chegada de 20 linhas de ônibus, entre elas as que vão aos terminais Vila Arens, Colônia, Cecap, Rami e Eloy Chaves.' },
    { q: 'O Centro de Jundiaí tem mais casas ou apartamentos?', a: 'Apartamentos. No Censo de 2022 eles eram 57% das moradias do bairro, e as casas, 42%.' },
  ],
  mapQuery: 'Centro, Jundiaí, SP',
  publicado: true,
};

/*
 * ANHANGABAÚ — ficha 15.
 *  - O post /lotus-blog/bairro-anhangabau-jundiai responde "vale a pena morar";
 *    aqui fica o guia. Não repita aquela pergunta no FAQ, para as duas páginas
 *    não disputarem a mesma busca.
 *  - JundiaíShopping: o endereço cai no bairro Vianelo, a cerca de 130 metros
 *    do Anhangabaú. Por isso "na divisa", e não "no bairro".
 *  - Jardim Ana Maria: a ficha de 2021 põe no Anhangabaú, mas no mapa do IBGE
 *    de 2022 quase todos os endereços (826 de 831) ficam no Retiro. Não é
 *    citado aqui; ver a nota em lib/bairros-taxonomia.ts.
 *  - Auten e condomínios: a landing e as páginas de condomínio deste site.
 */
const anhangabau: Bairro = {
  slug: 'anhangabau',
  nome: 'Anhangabaú',
  cidade: 'Jundiaí',
  tagline:
    'Na Região Oeste de Jundiaí, o bairro do Parque da Uva e do Bolão, com apartamentos, casas, comércio de rua e a rodoviária no mesmo lugar.',
  heroImg: '/bairros/anhangabau.jpg',
  stats: [
    { value: 'Região Oeste', label: 'localização em Jundiaí' },
    { value: '12.017', label: 'moradores no Censo de 2022' },
    { value: '50%', label: 'das moradias são apartamentos (2022)' },
    { value: '797', label: 'endereços de comércio e serviços (2022)' },
  ],
  tldr:
    'O Anhangabaú fica na Região Oeste de Jundiaí, na divisa com o Centro e o Vianelo. São 12.017 moradores, e as moradias se dividem quase ao meio entre casas e apartamentos (Censo de 2022). No mesmo bairro estão o Parque da Uva, o complexo esportivo do Bolão, a rodoviária, o Senai, o Senac e quase 800 endereços de comércio e serviços. É uma região para quem quer a cidade por perto e ainda poder escolher entre casa e prédio.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Aqui a conta é quase meio a meio: no Censo de 2022 eram 2.340 apartamentos e 2.282 casas. O uso do solo é 84,4% residencial e 14,6% comercial, pelo cadastro da Prefeitura de 2021. Na prática, dá para morar em casa ou em prédio sem ficar longe da clínica, da escola e da feira. O nome vem do tupi e quer dizer "águas maléficas", conta a ficha do bairro na Prefeitura. A terra foi loteada no fim do século XIX, com a chegada dos imigrantes. Depois vieram a Rodovia Anhanguera, nos anos 1940, e a Avenida Jundiaí e o Bolão, nos anos 1950, e o bairro cresceu com eles.' },
    { num: '2', title: 'Transporte e acessos', text: 'A rodoviária de Jundiaí, o Terminal José Alves, fica no bairro: Avenida Nove de Julho, 4000, perto da Rodovia Anhanguera. No transporte urbano, a linha 523 vai do Terminal Central ao Jardim Paulista passando pelo Anhangabaú e pela Vila Ana, com 27 viagens por sentido nos dias úteis e 25 aos sábados. Pela Avenida Jundiaí passam também as linhas 524, 526, 527, 528 e 942, e a 721 passa pela rodoviária. Metade das moradias do bairro está a até 1,6 km do Terminal Central, em linha reta.' },
    { num: '3', title: 'Comércio e serviços', text: 'O IBGE contou 797 endereços de comércio e serviços em 2022, o quarto maior número entre os 73 bairros de Jundiaí. Eles se concentram na Avenida Jundiaí, na Rua Barão de Teffé e na Avenida Francisco Pereira de Castro. Em saúde, o bairro só perde para o Centro: 76 endereços. O JundiaíShopping fica na divisa, na Avenida Nove de Julho. E há feira em três dias da semana: a feira livre às quintas, das 6h às 11h, no bolsão do Bolão, e o varejão do Parque da Uva às terças, das 17h às 21h, e aos sábados, das 7h às 11h.' },
    { num: '4', title: 'Escolas e saúde', text: 'O Senai (Rua Engenheiro Roberto Mange, 95) e o Senac (Rua Vicente Magaglio, 50) ficam no Anhangabaú. Na rede municipal, a EMEB Rotary Club atende a educação infantil na Avenida Francisco Pereira de Castro, 964, e a EMEB Profª Arcina Aparecida Nogueira Barboza é a creche da Vila Ana. A lista da Prefeitura de março de 2026 traz ainda oito escolas particulares e conveniadas de educação infantil no bairro. Para consultas, há a UBS Anhangabaú (Rua Hans Staden, 40), o Núcleo Integrado de Saúde (Avenida Carlos Salles Block, 74) e o Centro de Especialidades Odontológicas (Rua Barão de Teffé, 404).' },
    { num: '5', title: 'Lazer e espaços públicos', text: 'O Parque da Uva, na Avenida Jundiaí, é a casa da Festa da Uva; o nome oficial é Parque Comendador Antônio Carbonari. O Bolão, na Rua Rodrigo Soares de Oliveira, é o complexo esportivo Dr. Nicolino de Lucca, da Prefeitura: abre de segunda a sexta, das 6h às 22h, e aos sábados e domingos, das 6h às 18h. Quem mora por perto consegue encaixar o treino antes do trabalho e passar no varejão na volta.' },
    { num: '6', title: 'Condomínios e perfil imobiliário', text: 'O bairro é a soma de muitos loteamentos, como o Jardim Paulista, o Jardim Anhanguera, o Jardim Flórida, a Vila Ana, a Vila Loyola e a Vila Iracema. Vale conhecer mais de um antes de decidir. Entre os condomínios com portaria 24 horas, piscina e academia estão o Porto Rico, o Saint Marie, o Flex I, o Flex II e o Naturale Sport Acqua Life. Entre os lançamentos, o Auten Jundiaí, na Rua Ida Luchesi Gomes de Camargo, tem apartamentos de 128 a 264 m². Quem prefere casa não fica sem opção: elas são 49% das moradias.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Onde fica o Anhangabaú, em Jundiaí?', a: 'Na Região Oeste da cidade, na divisa com o Centro, o Vianelo, o Bonfiglioli, a Chácara Urbana, o Retiro e a Malota, entre outros. Reúne loteamentos como o Jardim Paulista, o Jardim Anhanguera, o Jardim Flórida e a Vila Ana.' },
    { q: 'A rodoviária de Jundiaí fica no Anhangabaú?', a: 'Sim. O Terminal Rodoviário José Alves fica na Avenida Nove de Julho, 4000, no Jardim Anhanguera, um dos loteamentos do bairro. A linha 721 liga a rodoviária ao Terminal Central.' },
    { q: 'Em que dias tem feira no Anhangabaú?', a: 'A feira livre é às quintas, das 6h às 11h, no bolsão do Bolão, na Rua Rodrigo Soares de Oliveira. O varejão do Parque da Uva funciona às terças, das 17h às 21h, e aos sábados, das 7h às 11h.' },
    { q: 'O Anhangabaú tem mais casas ou apartamentos?', a: 'É quase meio a meio: no Censo de 2022, 50% das moradias eram apartamentos e 49%, casas.' },
  ],
  mapQuery: 'Anhangabaú, Jundiaí, SP',
  publicado: true,
};

/*
 * MALOTA — ficha 153.
 *  - O uso do solo da ficha (84,4% residencial, 14,6% comercial) é igual ao do
 *    Anhangabaú e não combina com um bairro de três endereços de comércio:
 *    parece erro de cópia, então não entrou.
 *  - Escola, mercado e posto de saúde mais próximos: distância a partir das
 *    primeiras casas do bairro, e não do meio dele.
 *  - Visita à Serra: regra da Prefeitura em serradojapi.jundiai.sp.gov.br.
 *  - Applausi e Quinta da Malota: a landing e a página do condomínio neste site.
 *    O Quinta fica no bairro oficial Moisés, por isso "na divisa".
 */
const malota: Bairro = {
  slug: 'malota',
  nome: 'Malota',
  cidade: 'Jundiaí',
  tagline:
    'Na Região Oeste de Jundiaí, um bairro só de casas, com ruas de nome de árvore, vista para a Serra do Japi e ônibus até o Terminal Central.',
  heroImg: '/bairros/malota.jpg',
  stats: [
    { value: 'Região Oeste', label: 'localização em Jundiaí' },
    { value: '786', label: 'moradores no Censo de 2022' },
    { value: 'Só casas', label: 'nenhum apartamento no Censo de 2022' },
    { value: 'Linha 524', label: 'ônibus até o Terminal Central' },
  ],
  tldr:
    'A Malota é um bairro residencial da Região Oeste de Jundiaí, vizinho do Jardim Samambaia e do Anhangabaú. É pouca gente para muito espaço: 786 moradores em 3,6 km², todos em casas, segundo o Censo de 2022. Dentro do bairro quase não há comércio, e não há escola. O que se usa no dia a dia fica no Jardim Samambaia, ao lado, e a linha 524 vai todos os dias ao Terminal Central.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'A Malota é lugar de morar, não de fazer compras. O Censo de 2022 contou 275 casas ocupadas, espalhadas por 3,6 km², e nenhum apartamento. As ruas têm nome de árvore: Jequitibá, Jatobá, Jacarandá, Manacá, Figueira, Quaresmeiras. Com tanta área para pouca casa, o verde aparece entre uma e outra, e a Serra do Japi fecha a paisagem. É um bairro para quem quer espaço em volta e não se incomoda de sair de carro ou de ônibus para resolver o resto.' },
    { num: '2', title: 'Transporte e acessos', text: 'A linha 524 liga a Malota ao Terminal Central todos os dias. Nos dias úteis são 20 partidas, entre 5h40 e 23h10; aos sábados e aos domingos, sete (tabela em vigor desde abril de 2026). O trajeto direto tem 6,1 km e segue pela Avenida Jundiaí, pela Avenida Dr. Adilson Rodrigues e pela Avenida Comendador Gumercindo Barranqueiros. O outro passa também pelo Jardim Europa e pelo lago. Em linha reta, o meio do bairro fica a 3,3 km do Terminal Central e a 2,4 km do JundiaíShopping.' },
    { num: '3', title: 'Comércio e serviços', text: 'Dentro do bairro, o IBGE encontrou só três endereços de comércio e serviços em 2022. O dia a dia se resolve no Jardim Samambaia: o supermercado mais próximo fica na Avenida Comendador Gumercindo Barranqueiros, a cerca de 500 metros das primeiras casas da Malota, em linha reta. Às segundas, das 16h às 20h, a Feira do Produtor funciona na esquina da Avenida Dr. Adilson Rodrigues com a Rua Giuseppe Franco. Para o que faltar, há o JundiaíShopping, na Avenida Nove de Julho.' },
    { num: '4', title: 'Escolas e saúde', text: 'Não há escola nem posto de saúde dentro da Malota. As escolas mais próximas ficam no Jardim Samambaia e na Vila Ana, entre 800 metros e 1 km das primeiras casas, em linha reta. Na Vila Ana está também a unidade de saúde da família, na Rua Fausto Leônidas Bocchino, 250. O Hospital Universitário, na Praça da Rotatória, funciona 24 horas e fica a pouco mais de 1 km do começo do bairro. Quem tem filho em idade escolar deve pôr esse trajeto na conta antes de fechar negócio.' },
    { num: '5', title: 'Lazer e natureza', text: 'A vizinha mais famosa é a Serra do Japi, e a Estrada da Serra do Japi passa pela região da Malota. A mata é para olhar todo dia e visitar com hora marcada: na Reserva Biológica só se entra com monitor, nos fins de semana e feriados, em visitas organizadas pela Prefeitura. Dentro do bairro há a Praça Maria Augusta Pereira de Oliveira e a Área Verde Walter da Costa e Silva. E o Parque da Uva, no Anhangabaú, fica no caminho da linha 524.' },
    { num: '6', title: 'Condomínios e perfil imobiliário', text: 'Na Malota a escolha é entre casa e terreno. O Applausi Lago Samambaia é um loteamento fechado da região, com 41 lotes a partir de 500 m² em volta de um lago com ciclovia. O Residencial Quinta da Malota, na divisa com o bairro Moisés, tem portaria 24 horas, salão de festas e quadra poliesportiva. O bairro todo somava 341 domicílios em 2022, então nem sempre a casa certa está anunciada. Vale contar à Lotus o que você procura e acompanhar de perto.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Onde fica a Malota?', a: 'Na Região Oeste de Jundiaí, na divisa com o Samambaia, o Anhangabaú, o Gramadão, o Pracatú e o Moisés. O bairro reúne os loteamentos Chácara Malota e Parque Residencial Malota.' },
    { q: 'A Malota tem apartamentos?', a: 'No Censo de 2022, nenhum. Todas as moradias ocupadas do bairro eram casas.' },
    { q: 'Tem ônibus para a Malota?', a: 'Tem. A linha 524, Terminal Central – Malota, circula todos os dias: 20 partidas nos dias úteis e sete aos sábados e aos domingos, pela tabela em vigor desde abril de 2026.' },
    { q: 'Tem escola e mercado na Malota?', a: 'Dentro do bairro não há escola, e o comércio se resumia a três endereços em 2022. O supermercado e as escolas mais próximos ficam no Jardim Samambaia e na Vila Ana, a até 1 km das primeiras casas, em linha reta.' },
  ],
  mapQuery: 'Malota, Jundiaí, SP',
  publicado: true,
};

/*
 * JARDIM MESSINA — loteamento do bairro oficial Bonfiglioli (ficha 137). A
 * Lotus confirmou em 26/08/2026 que o trata como bairro.
 *  - Os números são das ruas que os Correios põem no Jardim Messina. Número do
 *    Bonfiglioli inteiro não entra como se fosse daqui.
 *  - Bosquinho: a Prefeitura reabriu em 24/09/2021, fechou para manutenção em
 *    outubro de 2023 e voltou a usar em 2024. Não achei o horário atual.
 */
const jardimMessina: Bairro = {
  slug: 'jardim-messina',
  nome: 'Jardim Messina',
  cidade: 'Jundiaí',
  tagline:
    'Ao lado da Avenida Nove de Julho, em Jundiaí, um bairro de ruas com nomes italianos e hospital, creches, padaria e ônibus perto de casa.',
  heroImg: '/bairros/jardim-messina.jpg',
  stats: [
    { value: 'Região Sul', label: 'localização em Jundiaí' },
    { value: '772', label: 'domicílios nas ruas do bairro (2022)' },
    { value: '54%', label: 'deles são apartamentos (2022)' },
    { value: 'Linha 721', label: 'ônibus por dentro do bairro' },
  ],
  tldr:
    'O Jardim Messina fica na Região Sul de Jundiaí, ao lado da Avenida Nove de Julho. No mapa oficial ele faz parte do Bonfiglioli, mas se reconhece pelo nome das ruas: Messina, Palermo, Catânia, Siracusa, Marsala. São 772 domicílios, um pouco mais da metade em apartamentos (Censo de 2022). O Hospital Universitário e duas creches municipais ficam no bairro, e o JundiaíShopping está a menos de 1 km, em linha reta.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Quase todas as ruas têm nome de cidade da Sicília, e o jeito de morar muda de uma para a outra. A Palermo, a Marsala, a Catânia e a Termini são ruas só de casas. Na Siracusa, na Módica e na Travessa Augusta predominam os prédios. A Messina, a principal, mistura os dois e concentra o comércio. No total, são 352 casas e 420 apartamentos (Censo de 2022). O Bonfiglioli, do qual o Jardim Messina faz parte no mapa da Prefeitura, leva o nome de uma das famílias que fundaram a CICA, a fábrica de conservas, em 1941.' },
    { num: '2', title: 'Transporte e acessos', text: 'O ônibus entra no bairro. A linha 721, que liga o Terminal Central ao Terminal Vila Arens, percorre as ruas Messina, Catânia, Termini e Palermo e passa também pela rodoviária: são 37 viagens por sentido nos dias úteis, 27 aos sábados e 26 aos domingos. A linha 968, entre os terminais Cecap e Rami, também usa a Rua Messina. Para quem vai de carro, a Avenida Nove de Julho está ao lado. Em linha reta, a rodoviária fica a cerca de 800 metros, e a Catedral, no Centro, a 1,8 km.' },
    { num: '3', title: 'Comércio e serviços', text: 'O comércio é de rua e de bairro. Dos 64 endereços de comércio e serviços contados em 2022, 36 ficam na Rua Messina: drogaria, lavanderia, pet shop, veterinário, barbearia, dentista, pilates e escola de música. Na Rua Módica há padaria e esfiharia. Para compras maiores, o JundiaíShopping está entre 300 e 800 metros das casas, em linha reta. E aos sábados, das 6h às 12h, a feira livre do Vianelo funciona na Rua Fortunato Mori, no bairro vizinho.' },
    { num: '4', title: 'Escolas e saúde', text: 'Duas creches municipais ficam lado a lado na Rua Palermo: a EMEB Alvarina Barbosa Martins, no número 21, e a EMEB Profª Brígida Gatto Rodrigues, no 23. A EMEB Antonino Messina, de ensino fundamental, fica na Rua Líbia, 140, no Bonfiglioli. No Vianelo está a escola estadual Siqueira Moraes, na Rua Vinte e Três de Maio, 541. O Hospital Universitário, na Praça da Rotatória, funciona 24 horas e abriga o Ambulatório de Saúde da Mulher. Nenhuma casa do bairro está a mais de 700 metros dele, em linha reta.' },
    { num: '5', title: 'Lazer e natureza', text: 'O Bosque Hermindo Rossi, conhecido como Bosquinho do Bonfiglioli, fica na Rua Palermo. É uma área verde com nascente, reaberta em setembro de 2021 depois de uma revitalização e usada também pelas creches vizinhas. Como já fechou para manutenção desde então, vale confirmar se está aberta antes de ir. Na região há ainda as praças Carlos Ienne, do Maçom, Domingos Semezato e Dr. José Godoy Ferraz. O Parque da Uva e o Bolão ficam no Anhangabaú, bairro vizinho.' },
    { num: '6', title: 'Condomínios e perfil imobiliário', text: 'Para escolher bem, comece pela rua. Quem quer casa olha primeiro a Palermo, a Marsala, a Catânia e a Termini. Quem quer apartamento, a Messina, a Siracusa e a Módica. Dois condomínios da Rua Messina têm portaria 24 horas, piscina e academia: o Piazza Messina, no número 80, e o Parque Jundiaí, no 336. Num anúncio, o mesmo endereço pode aparecer como Jardim Messina ou como Bonfiglioli, então vale procurar pelos dois nomes.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Jardim Messina é um bairro ou faz parte do Bonfiglioli?', a: 'Os dois. No mapa da Prefeitura, ele é um dos loteamentos do bairro Bonfiglioli, na Região Sul. Nos endereços dos Correios e no uso do dia a dia, aparece como bairro.' },
    { q: 'Quais ruas ficam no Jardim Messina?', a: 'Entre elas estão a Messina, a Palermo, a Catânia, a Siracusa, a Marsala, a Termini, a Módica, a Ragusa, a Caltagirone, a Paschoal Guzzo e a Travessa Augusta.' },
    { q: 'Tem hospital no Jardim Messina?', a: 'Tem. O Hospital Universitário fica na Praça da Rotatória, funciona 24 horas e abriga o Ambulatório de Saúde da Mulher, da Prefeitura.' },
    { q: 'Qual ônibus vai do Jardim Messina ao Centro?', a: 'A linha 721, Terminal Central – Terminal Vila Arens, que passa pelas ruas Messina, Catânia, Termini e Palermo. São 37 viagens por sentido nos dias úteis, 27 aos sábados e 26 aos domingos.' },
  ],
  mapQuery: 'Jardim Messina, Jundiaí, SP',
  publicado: true,
};

/*
 * JARDIM PACAEMBU — ficha 217.
 *  - Tombamento do Jayme Cintra: notícia da Prefeitura de 18/12/2026, "Estádio
 *    Jayme Cintra é oficialmente tombado". As três vias com regra para mudar
 *    fachada, altura ou volume são as que a notícia cita.
 */
const jardimPacaembu: Bairro = {
  slug: 'jardim-pacaembu',
  nome: 'Jardim Pacaembu',
  cidade: 'Jundiaí',
  tagline:
    'Na Região Leste de Jundiaí, um bairro de casas, com comércio de rua, escolas, ônibus para o Centro e o Estádio Dr. Jayme Cintra, casa do Paulista.',
  heroImg: '/bairros/jardim-pacaembu.jpg',
  stats: [
    { value: 'Região Leste', label: 'localização em Jundiaí' },
    { value: '7.667', label: 'moradores no Censo de 2022' },
    { value: '82%', label: 'das moradias são casas (2022)' },
    { value: '1957', label: 'inauguração do Jayme Cintra' },
  ],
  tldr:
    'O Jardim Pacaembu é um bairro residencial da Região Leste de Jundiaí e a casa do Paulista: o Estádio Dr. Jayme Cintra está aqui desde 1957. São 7.667 moradores, e 82% das moradias são casas (Censo de 2022). O comércio se concentra na Rua Dr. Antenor Soares Gandra, por onde passam ônibus para a Vila Arens, e a linha 953 leva ao Terminal Central. Quem pensa em reformar perto do estádio precisa conhecer a regra do tombamento, de dezembro de 2026.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O Jardim Pacaembu é bairro de casa: eram 2.517 no Censo de 2022, contra 450 apartamentos, e 94,4% do uso do solo é residencial (cadastro da Prefeitura, 2021). Vivem aqui 7.667 pessoas em 1,36 km². O endereço mais conhecido é o Estádio Dr. Jayme Cintra, inaugurado em 30 de maio de 1957 com um amistoso em que o Paulista venceu o Palmeiras por 3 a 1. Se a ideia é morar perto dele, visite a rua duas vezes: num dia comum e num dia de jogo.' },
    { num: '2', title: 'Transporte e acessos', text: 'A linha 953, entre o Terminal Colônia e o Terminal Central, tem um itinerário por dentro do Jardim Pacaembu, com 24 viagens por sentido nos dias úteis e pelo menos 20 nos fins de semana. Pela Avenida dos Imigrantes Italianos a mesma linha passa mais vezes: pelo menos 60 por sentido nos dias úteis. Para a Vila Arens, a 951 usa a Rua Dr. Antenor Soares Gandra, com 71. Em linha reta, o Terminal Central fica a cerca de 2,7 km, e o Terminal Colônia, a no máximo 1,6 km de qualquer casa do bairro.' },
    { num: '3', title: 'Comércio e serviços', text: 'O IBGE contou 331 endereços de comércio e serviços no bairro em 2022, e 116 deles, mais de um terço, ficam na Rua Dr. Antenor Soares Gandra. Ali se resolve a semana: padaria, mercado, farmácia, lotérica, posto e oficina. A Avenida dos Imigrantes Italianos e a Avenida Brígido Marcassa vêm em seguida. Aos domingos, das 7h às 11h, o varejão funciona na Avenida Alexandre Fleming.' },
    { num: '4', title: 'Escolas e saúde', text: 'A EMEB Profª Clotilde Mazzali Bollini, de educação infantil, fica na Rua Rubens Pires, 55. A EE Profª Maria de Lourdes de França Silveira, na Rua Pedro Nano, 175, tem também um Centro de Estudos de Línguas. Entre as particulares de educação infantil estão a Artistas e Arteiros, na Avenida Xisto Araripe Paraíso, e a Pequeno Aprendiz II, na Rua Dr. Antenor Soares Gandra. Na saúde, a Clínica da Família Ponte São João atende na Rua Dr. Antenor Soares Gandra, 391, e o Pronto Atendimento Ponte São João, na Avenida Luiz Zorzetti, 650, no bairro ao lado.' },
    { num: '5', title: 'Lazer e espaços públicos', text: 'O Jayme Cintra é mais que um campo de futebol para a cidade. Foi dali que a torcida acompanhou o Paulista na campanha do título da Copa do Brasil de 2005 e na única Libertadores do clube, em 2006. Em dezembro de 2026, a Prefeitura tombou o complexo como patrimônio de Jundiaí, com a fachada principal, o pórtico de entrada, a marquise e a posição original do gramado entre os itens protegidos. Nas ruas do bairro há ainda as praças Dr. Benedito Rigolo e Dr. Salim Gebram.' },
    { num: '6', title: 'Perfil imobiliário', text: 'Oito em cada dez moradias são casas, e o nome Jardim Pacaembu cobre vários loteamentos: Jardim Adélia, Jardim Dona Antônia de Jesus, Jardim Santana, Vila São João Batista e Lagoa da Traíra. Num anúncio, o endereço pode vir com qualquer um deles. Há uma regra nova para quem compra pensando em reformar: com o tombamento do estádio, mudar altura, volume ou fachada em imóveis próximos, nas ruas Rubens Pires e Zeferino Cosim e na Avenida Jurandir de Souza Lima, depende de autorização do COMPAC, o Conselho Municipal do Patrimônio Cultural. Pergunte sobre isso antes da proposta.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Onde fica o Jardim Pacaembu, em Jundiaí?', a: 'Na Região Leste, na divisa com o São Camilo, o Nambi, a Colônia, o Tamoio e a Ponte São João.' },
    { q: 'Qual estádio fica no Jardim Pacaembu?', a: 'O Estádio Dr. Jayme Cintra, do Paulista Futebol Clube, inaugurado em 30 de maio de 1957 e tombado como patrimônio de Jundiaí em dezembro de 2026.' },
    { q: 'Qual ônibus vai do Jardim Pacaembu ao Centro?', a: 'A linha 953, Terminal Colônia – Terminal Central. Um dos itinerários passa por dentro do bairro, com 24 viagens por sentido nos dias úteis; outro segue pela Avenida dos Imigrantes Italianos, com 60.' },
    { q: 'Posso reformar uma casa perto do Jayme Cintra?', a: 'Pode, mas em imóveis próximos ao estádio, nas ruas Rubens Pires e Zeferino Cosim e na Avenida Jurandir de Souza Lima, mudanças externas de altura, volume ou fachada dependem de autorização prévia do COMPAC, o Conselho Municipal do Patrimônio Cultural.' },
  ],
  mapQuery: 'Jardim Pacaembu, Jundiaí, SP',
  publicado: true,
};

/*
 * JARDIM COLONIAL — loteamento do bairro oficial Colônia (ficha 78). A Lotus
 * confirmou em 26/08/2026 que o trata como bairro.
 *  - Os números são das ruas que os Correios põem no Jardim Colonial: a Avenida
 *    Comendador Antônio Borin do 1815 ao 2801 e mais quatro. Número da Colônia
 *    inteira vai sempre com o nome dela.
 *  - Vigóre: a landing neste site. Fica na Colônia, fora do Jardim Colonial.
 */
const jardimColonial: Bairro = {
  slug: 'jardim-colonial',
  nome: 'Jardim Colonial',
  cidade: 'Jundiaí',
  tagline:
    'Na Região Leste de Jundiaí, um bairro pequeno e de casas, ao longo da Avenida Comendador Antônio Borin e a cerca de 1 km do Terminal Colônia.',
  heroImg: '/bairros/jardim-colonial.jpg',
  stats: [
    { value: 'Região Leste', label: 'localização em Jundiaí' },
    { value: '392', label: 'domicílios nas ruas do bairro (2022)' },
    { value: '77%', label: 'deles são casas (2022)' },
    { value: '1887', label: 'criação do núcleo colonial da região' },
  ],
  tldr:
    'O Jardim Colonial fica na Região Leste de Jundiaí, ao longo da Avenida Comendador Antônio Borin. No mapa oficial ele faz parte da Colônia, um dos bairros mais antigos da cidade, nascido de um núcleo de imigrantes criado em 1887. É pequeno: 392 domicílios no Censo de 2022, 77% deles casas. O comércio do dia a dia fica na avenida, e o Terminal Colônia, a cerca de 1 km, tem ônibus para o Centro e para a Vila Arens.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O Jardim Colonial cabe numa avenida e quatro ruas. Na Comendador Antônio Borin estão quase todo o comércio e os 92 apartamentos do bairro. Nas ruas Benedito Wenceslau Ferreira, Joaquim Jorge Martinho e Josué Zambon e na Travessa Vila Nostra, só casas (Censo de 2022). A história é a da Colônia: em 1887, no tempo de Pedro II, foi criado ali o Núcleo Colonial Barão de Jundiaí, para receber imigrantes em 221 alqueires a cerca de 3 km do Centro. Em 1894, os colonos já eram donos dos seus lotes.' },
    { num: '2', title: 'Transporte e acessos', text: 'O Terminal Colônia fica entre 500 metros e 1 km das casas do bairro, em linha reta. De lá, a linha 953 vai ao Terminal Central, com 60 viagens por sentido nos dias úteis só pelo itinerário da Avenida dos Imigrantes Italianos, e a 951 vai à Vila Arens, com 71. Na Avenida Comendador Antônio Borin passam as linhas 555, 556, 557 e 559, que ligam o terminal à Roseira, ao Spiandorello, ao Ivoturucaia e ao Jardim Molinari. Seguindo pela avenida se chega ao Caxambu. A Catedral, no Centro, fica a cerca de 3,5 km em linha reta.' },
    { num: '3', title: 'Comércio e serviços', text: 'Dos 27 endereços de comércio e serviços contados em 2022, 25 ficam na avenida: mercado, mercearia, café e padaria, posto de combustível, pet shop, oficinas e lojas de tinta. É o que resolve a semana sem sair do bairro. Às quintas, das 7h às 11h, o varejão da Colônia funciona na Rua Luiz Benachio, ao lado do terminal. Para ter mais escolha, basta contar com o resto da Colônia: somando o bairro oficial inteiro, eram 218 endereços.' },
    { num: '4', title: 'Escolas e saúde', text: 'A EMEB Profª Dina Rosete, creche e educação infantil, fica na Rua Luiz Brugnolli, 119, no Jardim do Lírio, a no máximo 700 metros das casas do bairro. A EE Barão de Jundiaí, na Avenida Jacinto Nalini, 451, a no máximo 800 metros, sempre em linha reta. Entre as particulares de educação infantil por perto estão a Contos do Aprender e a Espaço Criança II, e a linha 450 leva do Terminal Colônia à escola do Sesi no São Camilo. A UBS Colônia atende na Rua Profª Benedita Siqueira de Godoy, 11, no Jardim Roma.' },
    { num: '5', title: 'Lazer e espaços públicos', text: 'O complexo esportivo Dr. Romão de Souza, da Prefeitura, fica na Rua Luiz Benachio, entre 500 metros e 1 km das casas do Jardim Colonial. Abre de segunda a sexta, das 6h30 às 22h, e aos sábados e domingos, das 8h às 18h, o que deixa espaço para o treino antes ou depois do trabalho. O passeio de fim de semana também está perto: a mesma avenida segue até o Caxambu, bairro da Rota da Uva, com suas adegas e restaurantes.' },
    { num: '6', title: 'Perfil imobiliário', text: 'De cada dez moradias, quase oito são casas: 300 ao todo, 34 delas em vila ou condomínio. Os 92 apartamentos ficam na Avenida Comendador Antônio Borin. Como o bairro é pequeno, vale estender a procura ao resto da Colônia, onde viviam 11.930 pessoas em 2022 e 96,2% do uso do solo é residencial (cadastro da Prefeitura, 2021). É lá, na Avenida Nami Azém, 1093, a cerca de 1 km em linha reta, que fica o lançamento Vigóre, com apartamentos de 2 dormitórios e 53 a 54 m². E vale buscar pelos dois nomes: o mesmo endereço pode aparecer no anúncio como Jardim Colonial ou como Colônia.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Jardim Colonial é um bairro ou faz parte da Colônia?', a: 'Os dois. No mapa da Prefeitura, ele é um dos loteamentos do bairro Colônia, na Região Leste. Nos endereços dos Correios, aparece como bairro.' },
    { q: 'Quais ruas ficam no Jardim Colonial?', a: 'A Avenida Comendador Antônio Borin, do número 1815 ao 2801, as ruas Benedito Wenceslau Ferreira, Joaquim Jorge Martinho e Josué Zambon e a Travessa Vila Nostra, segundo os Correios.' },
    { q: 'O Jardim Colonial tem apartamentos?', a: 'Tem, mas são minoria: 92 dos 392 domicílios no Censo de 2022, todos na Avenida Comendador Antônio Borin.' },
    { q: 'Qual ônibus passa no Jardim Colonial?', a: 'Pela Avenida Comendador Antônio Borin passam as linhas 555, 556, 557 e 559, que saem do Terminal Colônia. Do terminal, a 953 vai ao Terminal Central e a 951, à Vila Arens.' },
  ],
  mapQuery: 'Jardim Colonial, Jundiaí, SP',
  publicado: true,
};

/* ---------------------------------------------------------------------------
 * JUNDIAÍ E ITUPEVA — segunda leva de guias
 *
 * Conteúdo enviado pela Lotus em 27/08/2026, num documento com 18 bairros.
 *
 * Os quatro que já estavam no ar (Eloy Chaves, Vianelo Bonfiglioli, Caxambu e
 * Medeiros) NÃO foram tocados, a pedido da Lotus: o documento traz versões
 * novas dos textos deles, e a orientação foi manter o que já estava publicado.
 *
 * O texto de cada bairro abaixo é o da Lotus, reorganizado nos blocos do
 * template. Os títulos dos blocos repetem a nomenclatura dos guias antigos
 * ("Comércio e serviços", "Transporte e acessos") para as páginas lerem igual.
 *
 * `dados: []` em todos: o documento não trouxe número de mercado, e a seção
 * "Transparência de mercado" só aparece com dado real. Os `stats` do topo saem
 * de afirmações do próprio texto, nunca de estimativa.
 *
 * As fotos chegaram em 08/09/2026 e estão em /public/bairros/<slug>.jpg. Horto
 * Florestal e Recanto Quarto Centenário seguem com `heroImg: ''` — as fotos
 * deles não vieram — e caem no gradiente do template até chegarem.
 * ------------------------------------------------------------------------- */

const parqueDoColegio: Bairro = {
  slug: 'parque-do-colegio',
  nome: 'Parque do Colégio',
  cidade: 'Jundiaí',
  tagline:
    'Bairro tradicional de Jundiaí que combina tranquilidade residencial, ruas arborizadas, infraestrutura completa e excelente localização.',
  heroImg: '/bairros/parque-do-colegio.jpg',
  stats: [
    { value: 'Anos 1950', label: 'origem do loteamento' },
    { value: 'Residencial', label: 'perfil predominante' },
    { value: 'Nove de Julho', label: 'principal acesso' },
  ],
  tldr:
    'O Parque do Colégio é um bairro tradicional de Jundiaí que combina tranquilidade residencial, ruas arborizadas, infraestrutura completa e excelente localização. Com origem em um loteamento residencial planejado na década de 1950, a região passou por um processo constante de valorização e hoje se destaca como uma das áreas mais agradáveis para morar na cidade.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O bairro possui perfil predominantemente residencial, com ambiente acolhedor, ruas tranquilas e forte sensação de bem-estar. Ao mesmo tempo, oferece fácil acesso a supermercados, farmácias, academias, restaurantes, comércios locais e serviços essenciais.' },
    { num: '2', title: 'História e formação', text: 'A origem está em um loteamento residencial planejado na década de 1950. A partir dele, a região passou por um processo constante de valorização e hoje se destaca como uma das áreas mais agradáveis para morar na cidade.' },
    { num: '3', title: 'Comércio e serviços', text: 'Supermercados, farmácias, academias, restaurantes e comércios locais ficam a pouca distância, sem que o bairro perca o clima residencial.' },
    { num: '4', title: 'Escolas e ensino', text: 'A região conta com instituições de ensino e serviços importantes, como escolas municipais, estaduais e o SESI, reforçando seu perfil familiar e estruturado.' },
    { num: '5', title: 'Transporte e acessos', text: 'A localização é outro grande diferencial: o bairro tem acesso rápido à Avenida Nove de Julho, à Rua do Retiro, à região central de Jundiaí e a outros importantes corredores urbanos.' },
    { num: '6', title: 'Perfil imobiliário', text: 'A região oferece casas térreas, sobrados, apartamentos e imóveis residenciais de médio e alto padrão, atendendo diferentes perfis de moradores e investidores.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Parque do Colégio é um bairro residencial?', a: 'Sim, o perfil é predominantemente residencial, com ruas tranquilas e ambiente acolhedor — e com comércio e serviços essenciais a pouca distância.' },
    { q: 'Que tipos de imóvel existem no Parque do Colégio?', a: 'Casas térreas, sobrados, apartamentos e imóveis residenciais de médio e alto padrão.' },
  ],
  mapQuery: 'Parque do Colégio, Jundiaí, SP',
  publicado: true,
};

const parqueDaRepresa: Bairro = {
  slug: 'parque-da-represa',
  nome: 'Parque da Represa',
  cidade: 'Jundiaí',
  tagline:
    'Na região norte de Jundiaí, um bairro que se destaca pela tranquilidade, pela infraestrutura completa e pela forte conexão com a natureza.',
  heroImg: '/bairros/parque-da-represa.jpg',
  stats: [
    { value: 'Zona norte', label: 'região de Jundiaí' },
    { value: 'Parque Linear', label: 'lazer no bairro' },
    { value: 'Condomínios', label: 'perfil predominante' },
  ],
  tldr:
    'O Parque da Represa, localizado na região norte de Jundiaí, é um bairro que se destaca pela tranquilidade, infraestrutura completa e forte conexão com a natureza. A região possui perfil residencial valorizado e oferece um ambiente agradável para famílias, profissionais e investidores que buscam qualidade de vida sem abrir mão da praticidade urbana.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'A região possui perfil residencial valorizado e oferece um ambiente agradável para famílias, profissionais e investidores que buscam qualidade de vida sem abrir mão da praticidade urbana.' },
    { num: '2', title: 'Lazer e natureza', text: 'Um dos grandes atrativos é a proximidade com áreas verdes e espaços de lazer ao ar livre. O Parque Linear é um dos principais destaques, com ciclovias, pistas de caminhada, playground infantil, academias ao ar livre e áreas de convivência.' },
    { num: '3', title: 'Comércio e serviços', text: 'O bairro conta com escolas, postos de saúde, padarias, mercados, restaurantes, comércios locais e serviços essenciais, garantindo praticidade para a rotina dos moradores.' },
    { num: '4', title: 'Condomínios e perfil imobiliário', text: 'A região abriga condomínios residenciais modernos, muitos deles com portaria 24 horas, piscinas, quadras esportivas, salões de festas e áreas de convivência.' },
    { num: '5', title: 'Transporte e acessos', text: 'A localização estratégica facilita o acesso a importantes pontos de lazer de Jundiaí, como o Parque da Cidade e o Mundo das Crianças, além de permitir deslocamento rápido para outras regiões da cidade.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O que tem de lazer no Parque da Represa?', a: 'O Parque Linear é o principal destaque, com ciclovias, pistas de caminhada, playground infantil, academias ao ar livre e áreas de convivência. O Parque da Cidade e o Mundo das Crianças ficam próximos.' },
    { q: 'Como são os condomínios da região?', a: 'São condomínios residenciais modernos, muitos com portaria 24 horas, piscinas, quadras esportivas, salões de festas e áreas de convivência.' },
  ],
  mapQuery: 'Parque da Represa, Jundiaí, SP',
  publicado: true,
};

const jardimTannus: Bairro = {
  slug: 'jardim-tannus',
  nome: 'Jardim Tannus',
  cidade: 'Jundiaí',
  tagline:
    'Na região oeste de Jundiaí, um bairro residencial conhecido pelo ambiente tranquilo, pelas ruas organizadas e pela proximidade com a Serra do Japi.',
  heroImg: '/bairros/jardim-tannus.jpg',
  stats: [
    { value: 'Zona oeste', label: 'região de Jundiaí' },
    { value: 'Serra do Japi', label: 'natureza ao lado' },
    { value: 'Casas e terrenos', label: 'perfil predominante' },
  ],
  tldr:
    'O Jardim Tannus, localizado na região oeste de Jundiaí, é um bairro residencial conhecido pelo ambiente tranquilo, ruas organizadas e proximidade com a natureza. Com perfil familiar, a região é formada principalmente por casas térreas, sobrados e terrenos residenciais, sendo uma ótima escolha para quem busca sossego, segurança e qualidade de vida.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O bairro possui ruas bem pavimentadas, iluminação pública, baixo fluxo intenso de veículos e uma atmosfera acolhedora, características que reforçam seu perfil residencial valorizado.' },
    { num: '2', title: 'Lazer e natureza', text: 'A proximidade com a Serra do Japi é um dos grandes diferenciais. Essa conexão com a natureza proporciona clima mais agradável, paisagens arborizadas, melhor qualidade do ar e uma rotina mais leve.' },
    { num: '3', title: 'Comércio e serviços', text: 'Mesmo sendo uma região tranquila, o bairro conta com fácil acesso a supermercados, escolas, farmácias, padarias, academias, comércios locais e serviços diversos.' },
    { num: '4', title: 'Transporte e acessos', text: 'A mobilidade é favorecida pela proximidade com a Rodovia Dom Gabriel Paulino Bueno Couto, que conecta o bairro a outras regiões de Jundiaí e a cidades vizinhas.' },
    { num: '5', title: 'Perfil imobiliário', text: 'A região é formada principalmente por casas térreas, sobrados e terrenos residenciais. Com imóveis diversificados e potencial de valorização, é uma escolha para quem deseja viver em um bairro residencial, organizado e próximo ao verde.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Jardim Tannus fica perto da Serra do Japi?', a: 'Sim. A proximidade com a Serra é um dos grandes diferenciais do bairro, e traz clima mais agradável, paisagens arborizadas e melhor qualidade do ar.' },
    { q: 'Que tipos de imóvel existem no Jardim Tannus?', a: 'Principalmente casas térreas, sobrados e terrenos residenciais, num bairro de perfil familiar.' },
  ],
  mapQuery: 'Jardim Tannus, Jundiaí, SP',
  publicado: true,
};

const jardimGuanabara: Bairro = {
  slug: 'jardim-guanabara',
  nome: 'Jardim Guanabara',
  cidade: 'Jundiaí',
  tagline:
    'Na região oeste de Jundiaí, um bairro residencial com tranquilidade, infraestrutura completa e fácil acesso às principais vias da cidade.',
  heroImg: '/bairros/jardim-guanabara.jpg',
  stats: [
    { value: 'Zona oeste', label: 'região de Jundiaí' },
    { value: 'Familiar', label: 'perfil predominante' },
    { value: 'Transporte público', label: 'atende o bairro' },
  ],
  tldr:
    'O Jardim Guanabara, localizado na região oeste de Jundiaí, é um bairro residencial que oferece tranquilidade, infraestrutura completa e fácil acesso às principais vias da cidade. Com ruas organizadas, clima familiar e boa estrutura urbana, é uma ótima opção para quem busca morar com conforto, segurança e praticidade.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'A região é formada principalmente por casas térreas, sobrados e imóveis familiares, mantendo uma atmosfera acolhedora e predominantemente residencial.' },
    { num: '2', title: 'Comércio e serviços', text: 'O bairro conta com escolas, supermercados, farmácias, padarias, academias, comércios locais e serviços essenciais nas proximidades, facilitando a rotina dos moradores.' },
    { num: '3', title: 'Lazer e convivência', text: 'Nos últimos anos, a região recebeu melhorias voltadas ao lazer e à qualidade de vida, como quadra poliesportiva, pista de caminhada e espaços de convivência.' },
    { num: '4', title: 'Transporte e acessos', text: 'A mobilidade é outro diferencial: o bairro tem fácil acesso a diferentes regiões de Jundiaí e é atendido por transporte público, o que ajuda quem precisa se deslocar diariamente.' },
    { num: '5', title: 'Perfil imobiliário', text: 'Com mercado imobiliário diversificado, boa localização e ambiente familiar, o Jardim Guanabara se destaca como uma região agradável para morar e com bom potencial de valorização.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Jardim Guanabara tem transporte público?', a: 'Sim, o bairro é atendido por transporte público e tem fácil acesso a diferentes regiões de Jundiaí.' },
    { q: 'Que tipos de imóvel existem no Jardim Guanabara?', a: 'Principalmente casas térreas, sobrados e imóveis de perfil familiar.' },
  ],
  mapQuery: 'Jardim Guanabara, Jundiaí, SP',
  publicado: true,
};

const gramadao: Bairro = {
  slug: 'gramadao',
  nome: 'Gramadão',
  cidade: 'Jundiaí',
  tagline:
    'Na região oeste de Jundiaí, um bairro conhecido pela tranquilidade, pelas áreas verdes e pela qualidade de vida.',
  heroImg: '/bairros/gramadao.jpg',
  stats: [
    { value: 'Zona oeste', label: 'região de Jundiaí' },
    { value: 'Arborizado', label: 'ambiente predominante' },
    { value: 'Casas e condomínios', label: 'perfil imobiliário' },
  ],
  tldr:
    'O Gramadão, localizado na região oeste de Jundiaí, é um bairro conhecido pela tranquilidade, áreas verdes e excelente qualidade de vida. Com perfil predominantemente residencial, a região é ideal para quem busca um ambiente mais reservado, arborizado e próximo à natureza, sem abrir mão da mobilidade urbana.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Com perfil predominantemente residencial, a região é ideal para quem busca um ambiente mais reservado, arborizado e próximo à natureza, sem abrir mão da mobilidade urbana.' },
    { num: '2', title: 'Lazer e natureza', text: 'O contato com a natureza é um dos principais atrativos. A presença de áreas arborizadas e espaços abertos contribui para uma rotina mais tranquila, com melhor qualidade do ar, menor poluição sonora e sensação constante de bem-estar.' },
    { num: '3', title: 'Condomínios e perfil imobiliário', text: 'O bairro oferece opções variadas de moradia, como casas térreas, sobrados, condomínios fechados e terrenos para construção. Entre os empreendimentos da região, destaca-se o Condomínio Villa Verde, reconhecido pela segurança e pela integração com o verde.' },
    { num: '4', title: 'Transporte e acessos', text: 'Apesar do clima calmo, a localização é estratégica. A proximidade com a Avenida Antônio Pincinato facilita o acesso a diferentes pontos de Jundiaí, enquanto as Rodovias Anhanguera e Bandeirantes ampliam a conexão com cidades vizinhas.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Como é o ambiente do Gramadão?', a: 'É um bairro predominantemente residencial, reservado e arborizado, com áreas verdes e espaços abertos, mas com acesso rápido a outras regiões da cidade.' },
    { q: 'Quais condomínios existem no Gramadão?', a: 'Entre os empreendimentos da região destaca-se o Condomínio Villa Verde, reconhecido pela segurança e pela integração com o verde.' },
  ],
  mapQuery: 'Gramadão, Jundiaí, SP',
  publicado: true,
};

const retiro: Bairro = {
  slug: 'retiro',
  nome: 'Retiro',
  cidade: 'Jundiaí',
  tagline:
    'Um dos bairros mais consolidados de Jundiaí, com infraestrutura completa, mobilidade privilegiada e imóveis de perfis bem diferentes entre si.',
  heroImg: '/bairros/retiro.jpg',
  stats: [
    { value: 'Zona oeste', label: 'região de Jundiaí' },
    { value: 'Misto', label: 'perfil urbano' },
    { value: 'Anhanguera', label: 'rodovia de acesso' },
  ],
  tldr:
    'O Retiro é um dos bairros mais consolidados e estratégicos de Jundiaí, conhecido pela combinação entre infraestrutura completa, mobilidade privilegiada e diversidade imobiliária. Localizado na região oeste da cidade, apresenta perfil urbano versátil, reunindo áreas residenciais, comerciais e empreendimentos de diferentes padrões.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O bairro apresenta perfil urbano versátil, reunindo áreas residenciais, comerciais e empreendimentos de diferentes padrões.' },
    { num: '2', title: 'Comércio e serviços', text: 'A infraestrutura é um dos grandes diferenciais: supermercados, farmácias, escolas, restaurantes, padarias, academias, bancos, comércios variados e serviços essenciais.' },
    { num: '3', title: 'Transporte e acessos', text: 'A localização é altamente estratégica, com acesso rápido à Avenida Prefeito Luiz Latorre, à Rua do Retiro, à Avenida Antônio Pincinato e à Rodovia Anhanguera. O bairro também é bem atendido por transporte público, com linhas que conectam os moradores a diferentes pontos da cidade.' },
    { num: '4', title: 'Perfil imobiliário', text: 'Na região é possível encontrar casas térreas, sobrados, apartamentos, condomínios residenciais e imóveis com perfil comercial, atendendo famílias, profissionais, jovens casais e investidores.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Por que o Retiro é considerado estratégico?', a: 'Pela mobilidade: o bairro tem acesso rápido à Avenida Prefeito Luiz Latorre, à Rua do Retiro, à Avenida Antônio Pincinato e à Rodovia Anhanguera, além de boa cobertura de transporte público.' },
    { q: 'Que tipos de imóvel existem no Retiro?', a: 'Casas térreas, sobrados, apartamentos, condomínios residenciais e imóveis de perfil comercial.' },
  ],
  mapQuery: 'Retiro, Jundiaí, SP',
  publicado: true,
};

const jardimSamambaia: Bairro = {
  slug: 'jardim-samambaia',
  nome: 'Jardim Samambaia',
  cidade: 'Jundiaí',
  tagline:
    'Uma das regiões mais valorizadas de Jundiaí: perfil residencial, ruas arborizadas, imóveis de alto padrão e localização estratégica.',
  heroImg: '/bairros/jardim-samambaia.jpg',
  stats: [
    { value: 'Alto padrão', label: 'perfil residencial' },
    { value: 'Jundiaí Shopping', label: 'comércio próximo' },
    { value: 'Anhanguera', label: 'rodovia de acesso' },
  ],
  tldr:
    'O Jardim Samambaia é uma das regiões mais valorizadas de Jundiaí, conhecida pelo perfil residencial, ruas arborizadas, imóveis de alto padrão e excelente localização. O bairro oferece um ambiente tranquilo, seguro e familiar, muito procurado por quem busca qualidade de vida sem abrir mão da praticidade urbana.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O bairro oferece um ambiente tranquilo, seguro e familiar, sendo muito procurado por quem busca qualidade de vida sem abrir mão da praticidade urbana.' },
    { num: '2', title: 'Perfil imobiliário', text: 'A região conta com casas amplas, condomínios sofisticados e ruas bem urbanizadas. O alto padrão residencial atrai famílias e investidores que procuram segurança, conforto e valorização imobiliária.' },
    { num: '3', title: 'Comércio e serviços', text: 'Escolas, supermercados, farmácias, academias, hospitais, o Jundiaí Shopping, a Avenida Jundiaí e diversas regiões comerciais importantes ficam próximos.' },
    { num: '4', title: 'Transporte e acessos', text: 'O acesso é rápido a importantes vias da cidade, como a Rodovia Anhanguera e a Avenida Nove de Julho.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Jardim Samambaia é um bairro nobre?', a: 'É uma das regiões mais valorizadas de Jundiaí, com casas amplas, condomínios sofisticados e ruas bem urbanizadas.' },
    { q: 'O que fica perto do Jardim Samambaia?', a: 'Escolas, supermercados, farmácias, academias, hospitais, o Jundiaí Shopping e a Avenida Jundiaí, além do acesso rápido à Rodovia Anhanguera e à Avenida Nove de Julho.' },
  ],
  mapQuery: 'Jardim Samambaia, Jundiaí, SP',
  publicado: true,
};

/**
 * Jardim Ermida I e II são deste guia desde 13/11/2026 (lib/bairros-taxonomia).
 *
 * Até então contavam para o Eloy Chaves: o mapeamento tinha vindo dos títulos
 * de AP676 e AP677 ("Vila Sereno, Eloy Chaves", com o campo bairro "Jardim
 * Ermida II"), e este guia existia sem listar imóvel nenhum. A auditoria do
 * site pediu em 28/10 e em 13/11 que o Eloy Chaves mostre só os imóveis do
 * bairro, e o texto que a Lotus enviou trata o Jardim Ermida como bairro
 * próprio, vizinho do Eloy Chaves. O Vila Sereno, como bairro gravado no
 * cadastro, continua no Eloy Chaves.
 */
const jardimErmida: Bairro = {
  slug: 'jardim-ermida',
  nome: 'Jardim Ermida',
  cidade: 'Jundiaí',
  tagline:
    'Uma das regiões mais promissoras de Jundiaí: tranquilidade, boa infraestrutura e acesso rápido às principais vias da cidade.',
  heroImg: '/bairros/jardim-ermida.jpg',
  stats: [
    { value: 'Condomínios', label: 'perfil predominante' },
    { value: 'Serra do Japi', label: 'natureza próxima' },
    { value: 'Anhanguera', label: 'rodovia de acesso' },
  ],
  tldr:
    'O Jardim Ermida está localizado em uma das regiões mais promissoras de Jundiaí e se destaca pela tranquilidade, boa infraestrutura e acesso rápido às principais vias da cidade. Com ambiente residencial calmo e proximidade com áreas verdes, é uma excelente opção para quem busca qualidade de vida, contato com a natureza e um clima seguro e acolhedor.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'O ambiente residencial é calmo e próximo de áreas verdes, o que faz do bairro uma opção para quem busca qualidade de vida, contato com a natureza e um clima seguro e acolhedor.' },
    { num: '2', title: 'Condomínios e perfil imobiliário', text: 'A região conta com condomínios fechados e conjuntos residenciais bem organizados, muitos deles com lazer e segurança, atraindo famílias que procuram conforto e praticidade.' },
    { num: '3', title: 'Transporte e acessos', text: 'A localização é um dos grandes diferenciais: fácil acesso à Rodovia Anhanguera e à Avenida Reynaldo Porcari, uma rota prática para quem trabalha em Jundiaí ou precisa se deslocar para Campinas, São Paulo e cidades vizinhas.' },
    { num: '4', title: 'Comércio e serviços', text: 'A infraestrutura do bairro é complementada pelas regiões próximas, especialmente o Eloy Chaves, que oferece supermercados, restaurantes, academias, bancos, escolas, farmácias e serviços essenciais.' },
    { num: '5', title: 'Lazer e natureza', text: 'Próximo à Serra do Japi, o Jardim Ermida favorece uma rotina com mais contato com a natureza, trilhas, parques e atividades ao ar livre.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O Jardim Ermida fica perto do Eloy Chaves?', a: 'Sim. A infraestrutura do bairro é complementada pelas regiões próximas, especialmente o Eloy Chaves, com supermercados, restaurantes, academias, bancos, escolas e farmácias.' },
    { q: 'Como é o acesso a partir do Jardim Ermida?', a: 'O bairro tem fácil acesso à Rodovia Anhanguera e à Avenida Reynaldo Porcari, o que facilita o deslocamento para Jundiaí, Campinas, São Paulo e cidades vizinhas.' },
  ],
  mapQuery: 'Jardim Ermida, Jundiaí, SP',
  publicado: true,
};

const hortoFlorestal: Bairro = {
  slug: 'horto-florestal',
  nome: 'Horto Florestal',
  cidade: 'Jundiaí',
  tagline:
    'Bairro de Jundiaí com forte ligação histórica, natureza presente e excelente infraestrutura urbana.',
  heroImg: '',
  stats: [
    { value: 'Século XX', label: 'origem do bairro' },
    { value: 'Parque da Cidade', label: 'lazer próximo' },
    { value: 'Maxi Shopping', label: 'comércio próximo' },
  ],
  tldr:
    'O Horto Florestal é um bairro de Jundiaí com forte ligação histórica, natureza presente e excelente infraestrutura urbana. Suas origens estão relacionadas ao início do século XX, quando a região fazia parte de projetos ligados à Companhia Paulista de Estradas de Ferro. Com o tempo, a área se transformou em um bairro completo, arborizado e muito procurado por famílias e investidores.',
  guide: [
    { num: '1', title: 'História e formação', text: 'As origens estão no início do século XX, quando a região fazia parte de projetos ligados à Companhia Paulista de Estradas de Ferro. Com o tempo, a área se transformou em um bairro completo, arborizado e muito procurado por famílias e investidores.' },
    { num: '2', title: 'Comércio e serviços', text: 'O bairro conta com escolas públicas, opções de serviços, comércios e fácil acesso a importantes pontos da cidade. O Maxi Shopping Jundiaí é outro destaque, com lojas, restaurantes, cinema e serviços variados.' },
    { num: '3', title: 'Lazer e natureza', text: 'Um dos grandes atrativos é a proximidade com o Parque da Cidade, um dos espaços de lazer ao ar livre mais conhecidos de Jundiaí, ideal para caminhadas, atividades esportivas e contato com a natureza.' },
    { num: '4', title: 'Transporte e acessos', text: 'A localização é estratégica, com fácil acesso a bairros como Vila Rio Branco, Vila Hortolândia e a região do Parque da Cidade.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Qual é a origem do Horto Florestal?', a: 'As origens estão no início do século XX, quando a região fazia parte de projetos ligados à Companhia Paulista de Estradas de Ferro.' },
    { q: 'O que tem de lazer perto do Horto Florestal?', a: 'O Parque da Cidade, um dos espaços de lazer ao ar livre mais conhecidos de Jundiaí, e o Maxi Shopping Jundiaí, com lojas, restaurantes e cinema.' },
  ],
  mapQuery: 'Horto Florestal, Jundiaí, SP',
  publicado: true,
};

const vilaHortolandia: Bairro = {
  slug: 'vila-hortolandia',
  nome: 'Vila Hortolândia',
  cidade: 'Jundiaí',
  tagline:
    'Na região oeste de Jundiaí, um bairro que combina tradição, infraestrutura completa e excelente mobilidade urbana.',
  heroImg: '/bairros/vila-hortolandia.jpg',
  stats: [
    { value: 'Zona oeste', label: 'região de Jundiaí' },
    { value: 'Misto', label: 'perfil do bairro' },
    { value: 'Anhanguera', label: 'rodovia de acesso' },
  ],
  tldr:
    'A Vila Hortolândia, localizada na região oeste de Jundiaí, é um bairro que combina tradição, infraestrutura completa e excelente mobilidade urbana. Com perfil misto, a região reúne áreas residenciais e comerciais, oferecendo casas, sobrados e apartamentos em condomínios — uma diversidade que atende diferentes perfis de moradores e investidores.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Com perfil misto, a região reúne áreas residenciais e comerciais, oferecendo casas, sobrados e apartamentos em condomínios. Essa diversidade atende diferentes perfis de moradores e investidores.' },
    { num: '2', title: 'Comércio e serviços', text: 'O bairro conta com ampla oferta de serviços e comércios, como supermercados, escolas, farmácias, restaurantes, padarias, academias e estabelecimentos diversos, garantindo praticidade na rotina dos moradores.' },
    { num: '3', title: 'Lazer e convivência', text: 'A região também oferece praças e espaços públicos voltados ao lazer e às atividades ao ar livre, contribuindo para o bem-estar da comunidade.' },
    { num: '4', title: 'Transporte e acessos', text: 'Situada entre a Rodovia Anhanguera e o Rio Jundiaí, a região tem acesso facilitado à Avenida Prefeito Luiz Latorre, à Rua do Retiro e à Avenida Nove de Julho. O bairro também é bem atendido por transporte público.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'A Vila Hortolândia é residencial ou comercial?', a: 'As duas coisas. O perfil é misto: a região reúne áreas residenciais e comerciais, com casas, sobrados e apartamentos em condomínios.' },
    { q: 'Onde fica a Vila Hortolândia?', a: 'Na região oeste de Jundiaí, entre a Rodovia Anhanguera e o Rio Jundiaí, com acesso à Avenida Prefeito Luiz Latorre, à Rua do Retiro e à Avenida Nove de Julho.' },
  ],
  mapQuery: 'Vila Hortolândia, Jundiaí, SP',
  publicado: true,
};

const aeroporto: Bairro = {
  slug: 'aeroporto',
  nome: 'Aeroporto',
  cidade: 'Jundiaí',
  tagline:
    'Na região oeste de Jundiaí, um bairro que combina história, tranquilidade e grande potencial de valorização.',
  heroImg: '/bairros/aeroporto.jpg',
  stats: [
    { value: 'Desde 1941', label: 'aeroporto em atividade' },
    { value: 'Zona oeste', label: 'região de Jundiaí' },
    { value: 'Em expansão', label: 'projetos urbanos' },
  ],
  tldr:
    'O bairro Aeroporto, localizado na região oeste de Jundiaí, combina história, tranquilidade e grande potencial de valorização. A região é marcada pela presença do Aeroporto Estadual Comandante Rolim Adolfo Amaro, em atividade desde 1941, e possui raízes ligadas à aviação civil e à pesquisa agrícola.',
  guide: [
    { num: '1', title: 'História e formação', text: 'A região é marcada pela presença do Aeroporto Estadual Comandante Rolim Adolfo Amaro, em atividade desde 1941, e possui raízes ligadas à aviação civil e à pesquisa agrícola.' },
    { num: '2', title: 'Como é viver aqui', text: 'Com infraestrutura consolidada e projetos de expansão urbana em andamento, o bairro apresenta boas perspectivas para investimentos de médio e longo prazo.' },
    { num: '3', title: 'Escolas e serviços', text: 'Entre os destaques da região estão instituições de ensino reconhecidas, como o Colégio Degraus e a Etec Benedito Storani, além de serviços comunitários.' },
    { num: '4', title: 'Lazer e natureza', text: 'O Parque Botânico Eloy Chaves fica entre os espaços de lazer próximos ao bairro.' },
    { num: '5', title: 'Transporte e acessos', text: 'A localização é estratégica, com fácil acesso a bairros importantes como Eloy Chaves, Recanto Quarto Centenário, Fazenda Grande e Distrito Industrial.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Desde quando o aeroporto funciona?', a: 'O Aeroporto Estadual Comandante Rolim Adolfo Amaro está em atividade desde 1941, e é o que marca a identidade do bairro.' },
    { q: 'Quais escolas existem no bairro Aeroporto?', a: 'Entre as instituições reconhecidas da região estão o Colégio Degraus e a Etec Benedito Storani.' },
  ],
  mapQuery: 'Aeroporto, Jundiaí, SP',
  publicado: true,
};

const engordadouro: Bairro = {
  slug: 'engordadouro',
  nome: 'Engordadouro',
  cidade: 'Jundiaí',
  tagline:
    'Na região noroeste de Jundiaí, um bairro em transformação que une tradição, desenvolvimento urbano, áreas verdes e qualidade de vida.',
  heroImg: '/bairros/engordadouro.jpg',
  stats: [
    { value: 'Zona noroeste', label: 'região de Jundiaí' },
    { value: 'Parque Ângelo Costa', label: 'lazer no bairro' },
    { value: 'Condomínios', label: 'perfil predominante' },
  ],
  tldr:
    'O Engordadouro é um bairro em constante transformação na região noroeste de Jundiaí, unindo tradição, desenvolvimento urbano, áreas verdes e qualidade de vida. A região, que possui origem ligada a atividades agrícolas e industriais, hoje abriga diversos empreendimentos residenciais, condomínios e apartamentos.',
  guide: [
    { num: '1', title: 'História e formação', text: 'A região possui origem ligada a atividades agrícolas e industriais, e hoje abriga diversos empreendimentos residenciais, condomínios e apartamentos, com opções variadas para diferentes perfis de moradores.' },
    { num: '2', title: 'Condomínios e perfil imobiliário', text: 'Entre os condomínios e empreendimentos da região estão o Vintage Engordadouro Condomínio Club, o Reservatto Residenziale, o Parque dos Jatobás e o Resort Santa Angela.' },
    { num: '3', title: 'Comércio e serviços', text: 'O bairro conta com boa estrutura educacional, com escolas de educação infantil, ensino fundamental e unidade universitária, além de comércios e serviços variados, como supermercados, postos de combustível, oficinas, restaurantes, pizzarias e o CEASA de Jundiaí.' },
    { num: '4', title: 'Lazer e natureza', text: 'Um dos principais atrativos é o Parque Ângelo Costa, uma ampla área de lazer com trilhas, lagos, mirantes, quiosques, academia ao ar livre, parque infantil, quadras esportivas, áreas adaptadas e espaço pet-friendly.' },
    { num: '5', title: 'Transporte e acessos', text: 'A localização é estratégica, com proximidade das Rodovias Anhanguera e Dom Gabriel Paulino Bueno Couto, o que facilita o acesso a outras regiões de Jundiaí, Campinas e São Paulo.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'O que tem no Parque Ângelo Costa?', a: 'Trilhas, lagos, mirantes, quiosques, academia ao ar livre, parque infantil, quadras esportivas, áreas adaptadas e espaço pet-friendly.' },
    { q: 'Quais condomínios existem no Engordadouro?', a: 'Entre eles estão o Vintage Engordadouro Condomínio Club, o Reservatto Residenziale, o Parque dos Jatobás e o Resort Santa Angela.' },
  ],
  mapQuery: 'Engordadouro, Jundiaí, SP',
  publicado: true,
};

const recantoQuartoCentenario: Bairro = {
  slug: 'recanto-quarto-centenario',
  nome: 'Recanto Quarto Centenário',
  cidade: 'Jundiaí',
  tagline:
    'Bairro residencial de Jundiaí que se destaca pela tranquilidade, pela infraestrutura e pela localização estratégica.',
  heroImg: '',
  stats: [
    { value: 'Familiar', label: 'perfil predominante' },
    { value: 'Eloy Chaves', label: 'bairro vizinho' },
    { value: 'Três rodovias', label: 'acessos próximos' },
  ],
  tldr:
    'O Recanto Quarto Centenário, também conhecido como Recanto IV Centenário, é um bairro residencial de Jundiaí que se destaca pela tranquilidade, infraestrutura e localização estratégica. Com ambiente familiar e acolhedor, a região é ideal para quem busca conforto, segurança e qualidade de vida em uma área bem conectada da cidade.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'Com ambiente familiar e acolhedor, a região é ideal para quem busca conforto, segurança e qualidade de vida em uma área bem conectada da cidade. A atmosfera é tranquila e há áreas verdes por perto.' },
    { num: '2', title: 'Comércio e serviços', text: 'O bairro conta com comércios e serviços que atendem às necessidades do dia a dia.' },
    { num: '3', title: 'Perfil imobiliário', text: 'As opções imobiliárias são variadas: apartamentos, casas e imóveis em condomínios fechados.' },
    { num: '4', title: 'Transporte e acessos', text: 'A localização é um dos principais diferenciais. Próximo ao Eloy Chaves, o bairro tem fácil acesso às Rodovias Anhanguera, Bandeirantes e Dom Gabriel, além da Avenida Nove de Julho, o que facilita o deslocamento para o centro de Jundiaí e cidades vizinhas. A região também é atendida por transporte público.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Recanto Quarto Centenário e Recanto IV Centenário são o mesmo bairro?', a: 'Sim, são dois nomes para a mesma região de Jundiaí.' },
    { q: 'Como é o acesso a partir do Recanto Quarto Centenário?', a: 'O bairro fica próximo ao Eloy Chaves e tem fácil acesso às Rodovias Anhanguera, Bandeirantes e Dom Gabriel, além da Avenida Nove de Julho. Também é atendido por transporte público.' },
  ],
  mapQuery: 'Recanto Quarto Centenário, Jundiaí, SP',
  publicado: true,
};

// `jardim-primavera-itupeva` e não `jardim-primavera`, pelo mesmo motivo do
// `centro-itupeva`: Jardim Primavera é um dos nomes de bairro mais repetidos do
// país, e o slug é a URL pública — colidir depois obrigaria a redirecionar. O
// sufixo ainda ajuda a busca local, que é feita por bairro + cidade.
const jardimPrimavera: Bairro = {
  slug: 'jardim-primavera-itupeva',
  nome: 'Jardim Primavera',
  cidade: 'Itupeva',
  tagline:
    'Bairro residencial de Itupeva que se destaca pela tranquilidade, pela infraestrutura completa e pela localização próxima ao centro da cidade.',
  heroImg: '',
  stats: [
    { value: '~300 m²', label: 'lote típico do bairro' },
    { value: 'Familiar', label: 'perfil predominante' },
    { value: 'Av. Guanabara', label: 'principal acesso' },
  ],
  tldr:
    'O Jardim Primavera, localizado em Itupeva, é um bairro residencial que se destaca pela tranquilidade, infraestrutura completa e excelente localização próxima ao centro da cidade. Com perfil familiar, reúne casas térreas, sobrados, terrenos amplos e ruas organizadas, criando um ambiente acolhedor para quem busca conforto, segurança e praticidade.',
  guide: [
    { num: '1', title: 'Como é viver aqui', text: 'A região possui lotes com aproximadamente 300 m², ruas largas, clima residencial e baixo fluxo intenso de veículos, o que proporciona mais privacidade e qualidade de vida aos moradores.' },
    { num: '2', title: 'Comércio e serviços', text: 'Mesmo mantendo uma atmosfera tranquila, o bairro oferece fácil acesso a supermercados, farmácias, restaurantes, academias, escolas, comércios e serviços essenciais.' },
    { num: '3', title: 'Lazer e natureza', text: 'A Praça Amadeu Poli é um dos espaços mais frequentados da região, com área para caminhadas, playground infantil, espaços arborizados e ambiente de convivência.' },
    { num: '4', title: 'Transporte e acessos', text: 'A localização próxima à Avenida Guanabara facilita o deslocamento para o centro de Itupeva e outras regiões da cidade. O transporte público também atende o bairro.' },
    { num: '5', title: 'Perfil imobiliário', text: 'O bairro reúne casas térreas, sobrados, terrenos amplos e ruas organizadas, num ambiente acolhedor e de valorização constante.' },
  ],
  dados: [],
  tipologias: [],
  faq: [
    { q: 'Qual o tamanho dos lotes no Jardim Primavera?', a: 'A região possui lotes com aproximadamente 300 m², com ruas largas e baixo fluxo intenso de veículos.' },
    { q: 'O Jardim Primavera fica perto do centro de Itupeva?', a: 'Sim. A localização próxima à Avenida Guanabara facilita o deslocamento para o centro de Itupeva e para outras regiões da cidade, e o bairro é atendido por transporte público.' },
  ],
  mapQuery: 'Jardim Primavera, Itupeva, SP',
  publicado: true,
};

// A ordem daqui define a ordem do índice, inclusive das cidades: os bairros de
// Jundiaí primeiro, depois os de Itupeva.
export const BAIRROS: Bairro[] = [
  eloyChaves,
  vianeloBonfiglioli,
  medeiros,
  caxambu,
  parqueDoColegio,
  parqueDaRepresa,
  jardimTannus,
  jardimGuanabara,
  gramadao,
  retiro,
  jardimSamambaia,
  jardimErmida,
  hortoFlorestal,
  vilaHortolandia,
  aeroporto,
  engordadouro,
  recantoQuartoCentenario,
  jardimMessina,
  jardimPacaembu,
  vilaRioBranco,
  jardimColonial,
  centroJundiai,
  anhangabau,
  malota,
  centroItupeva,
  novaMonteSerrat,
  residencialSaoVenancio,
  jardimPrimavera,
];

const BY_SLUG = new Map(BAIRROS.map((b) => [b.slug, b]));

/** Um bairro pelo slug (undefined se não existir). */
export function getBairro(slug: string): Bairro | undefined {
  return BY_SLUG.get(slug);
}

/**
 * O nome do bairro do jeito que entra numa frase da página. Só "Centro"
 * precisa disto: há um guia em Jundiaí e outro em Itupeva, e sozinho o nome não
 * diz qual. Até 23/12/2026 a página escrevia "Morar em Centro, Itupeva".
 */
export function bairroNaFrase(b: { nome: string; cidade: string }): { nome: string; em: string; emNaCidade: string } {
  if (b.nome === 'Centro') {
    const nome = `Centro de ${b.cidade}`;
    return { nome, em: `no ${nome}`, emNaCidade: `no ${nome}` };
  }
  return { nome: b.nome, em: `em ${b.nome}`, emNaCidade: `em ${b.nome}, ${b.cidade}` };
}

/**
 * `<title>` do guia: a forma mais completa que cabe em 70 caracteres, sempre
 * com a cidade. Até 13/11/2026 era uma forma só, e "Morar em Eloy Chaves,
 * Jundiaí: guia do bairro e imóveis | Lotus Brokers" tinha 71 (auditoria do
 * site, item "Título até 70 caracteres, com a cidade").
 */
export function tituloDoGuia(b: { nome: string; cidade: string }): string {
  const base = `Morar ${bairroNaFrase(b).emNaCidade}`;
  const formas = [`${base}: guia do bairro e imóveis | Lotus Brokers`, `${base}: guia do bairro | Lotus Brokers`, `${base} | Lotus Brokers`];
  return formas.find((t) => t.length <= 70) ?? formas[formas.length - 1];
}

/** Todos os slugs (para generateStaticParams). */
export function bairroSlugs(): string[] {
  return BAIRROS.map((b) => b.slug);
}

/**
 * Slugs que o sitemap deve oferecer ao Google.
 *
 * Separado de bairroSlugs() de propósito: o prerender quer TODOS os bairros
 * (a página existe e é navegável), mas o sitemap só pode listar o que a página
 * autoriza indexar. Um bairro com `publicado: false` responde com robots
 * noindex; anunciá-lo no sitemap seria pedir ao Google para rastrear uma URL
 * que manda embora — sinal contraditório, do tipo que derruba a confiança no
 * sitemap inteiro.
 */
export function bairroSlugsIndexaveis(): string[] {
  return BAIRROS.filter((b) => b.publicado).map((b) => b.slug);
}

/** Cards do índice (nome, cidade, tagline curta, imagem). */
export function listBairros(): Bairro[] {
  return BAIRROS;
}

/**
 * Vizinhos de um bairro: até 4 guias publicados da mesma cidade, os que vêm
 * depois dele na lista, dando a volta (lib/girar). Até 06/11/2026 eram sempre
 * os 4 primeiros da cidade: Gramadão, Jardim Tannus e Aeroporto, por exemplo,
 * nunca recebiam link de outro guia, e um guia `publicado: false` (noindex)
 * podia levar o link no lugar de um publicado.
 */
export function bairrosVizinhos(slug: string): Bairro[] {
  const atual = getBairro(slug);
  if (!atual) return [];
  const daCidade = BAIRROS.filter((b) => b.cidade === atual.cidade && (b.publicado || b.slug === slug));
  const aqui = daCidade.findIndex((b) => b.slug === slug);
  return girar(daCidade, aqui + 1)
    .filter((b) => b.slug !== slug)
    .slice(0, 4);
}

const semAcento = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * O guia de bairro de um endereço do cadastro (bairro e cidade como o
 * dashboard grava), ou null.
 *
 * Passa pelo mapa de pertencimento (sub-bairro → guia, ver
 * lib/bairros-taxonomia) e confere a cidade: o "Centro" de um imóvel em
 * Jundiaí não pode levar ao guia do Centro de Itupeva. Sem cidade informada,
 * vale só o nome, desde que ele seja de um guia só: "Centro" sem cidade não
 * aponta para nenhum dos dois.
 *
 * Usado pela página do imóvel, pela do condomínio e pelo guia, para listar os
 * lançamentos do bairro: as três apontam para o mesmo guia pela mesma regra.
 */
export function guiaDoBairro(bairro: string | null | undefined, cidade?: string | null): Bairro | null {
  const candidatos = cidade?.trim() ? BAIRROS.filter((b) => semAcento(b.cidade) === semAcento(cidade)) : BAIRROS;
  const nome = bairroDoGuia(bairro, candidatos.map((b) => b.nome));
  const guias = nome ? candidatos.filter((b) => b.nome === nome) : [];
  return guias.length === 1 ? guias[0] : null;
}
