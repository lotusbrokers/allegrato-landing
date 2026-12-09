/**
 * Hub de simuladores de financiamento imobiliário (/lotus-simuladores).
 *
 * Pedido do radar competitivo (item aberto desde o ciclo C2, "hub de
 * simuladores de banco"): concorrentes da praça levam o visitante ao
 * simulador de cada banco. Até 09/12/2026 a Lotus não calculava parcela no
 * site, por decisão de 2026 (ver components/CtaSimulacao.tsx: número de
 * simulador próprio envelhece e vira expectativa quebrada). Desde então, a
 * pedido da Lotus, há o simulador próprio em
 * /lotus-simuladores/simulador-de-financiamento (lib/simulador-financiamento.ts),
 * com fonte e data em cada regra. Aqui continua o caminho até o simulador
 * OFICIAL de cada banco, mais o que ter em mãos para simular.
 *
 * ENDEREÇOS trocados em 30/11/2026, a pedido da Lotus (página "Financiamento
 * e bancos", com o logo de cada banco), e conferidos no navegador:
 *  - Caixa: o simulador habitacional. O servidor responde 404 na rota /home,
 *    mas o aplicativo abre normalmente;
 *  - Banco do Brasil e Santander: o próprio simulador, em subdomínio de
 *    aplicativo, que muda mais que a página do produto. No Santander, o
 *    endereço enviado (#/simulacao/dados-simulacao) era o do Crédito com
 *    Garantia de Imóvel; ficou o do financiamento (#/dados-pessoais, o botão
 *    "Simule e contrate" do portal), com o ok do dono;
 *  - Itaú: a página do crédito imobiliário, com o botão "Simular";
 *  - Bradesco: a página "Simulador de Crédito Imobiliário". A âncora
 *    #box1-comprar veio no endereço enviado e não existia na página em 30/11:
 *    a página só abre no topo.
 * Banco muda endereço sem avisar: reconferir quando o radar apontar link
 * quebrado, e trocar SIMULADORES_CONFERIDOS_EM.
 *
 * LOGOS em public/bancos: SVG do Wikimedia Commons (domínio público como
 * obra; são marcas registradas, usadas só para identificar o simulador de
 * cada banco). Itaú com a marca de 2023 e Caixa com a de 2026, tirada do kit
 * de marcas da própria Caixa. Os de Itaú e Santander vieram sem viewBox, que
 * foi acrescentado com o tamanho deles: sem viewBox o <img> corta o desenho
 * em vez de escalar.
 *
 * Módulo puro: a página (servidor) e o teste importam daqui.
 */

export type Simulador = {
  banco: string;
  /** Endereço oficial, sempre no site do próprio banco. */
  url: string;
  /** Uma linha sobre o que o visitante encontra lá. */
  nota: string;
  /** Logo (SVG em public/) e a proporção largura/altura do viewBox dele. */
  logo: { src: string; proporcao: number };
};

export const SIMULADORES_CONFERIDOS_EM = '2026-11-30';

export const SIMULADORES: readonly Simulador[] = [
  {
    banco: 'Caixa',
    url: 'https://simuladorhabitacao.caixa.gov.br/home',
    nota: 'Simulador habitacional da Caixa, com o Minha Casa, Minha Vida.',
    logo: { src: '/bancos/caixa.svg', proporcao: 4.13 },
  },
  {
    banco: 'Banco do Brasil',
    url: 'https://cim-simulador-imovelproprio.apps.bb.com.br/simulacao-imobiliario/sobre-imovel',
    nota: 'Simulador de financiamento imobiliário do BB, que começa pelo CPF.',
    logo: { src: '/bancos/banco-do-brasil.svg', proporcao: 7.14 },
  },
  {
    banco: 'Itaú',
    url: 'https://www.itau.com.br/emprestimos-financiamentos/credito-imobiliario',
    nota: 'Página do crédito imobiliário do Itaú, com o simulador.',
    logo: { src: '/bancos/itau.svg', proporcao: 1 },
  },
  {
    banco: 'Bradesco',
    url: 'https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/encontre-seu-credito/simuladores-imoveis.shtm#box1-comprar',
    nota: 'Simulador de crédito imobiliário do Bradesco.',
    logo: { src: '/bancos/bradesco.svg', proporcao: 5.32 },
  },
  {
    banco: 'Santander',
    url: 'https://www.negociosimobiliarios.santander.com.br/negociosimobiliarios/#/dados-pessoais',
    nota: 'Simulador de financiamento imobiliário do Santander, que começa pelos dados pessoais.',
    logo: { src: '/bancos/santander.svg', proporcao: 4.44 },
  },
];

/**
 * O que ter em mãos para a simulação sair perto da realidade. Os números são
 * os do guia "Como financiar a compra do seu primeiro imóvel" (regras
 * vigentes em outubro de 2026, conferidas na publicação).
 */
export const ANTES_DE_SIMULAR: readonly { titulo: string; texto: string }[] = [
  { titulo: 'Renda bruta da família', texto: 'Os bancos limitam a parcela a cerca de 30% da renda bruta, e dá para somar a renda de mais de uma pessoa.' },
  { titulo: 'Valor do imóvel', texto: 'O banco financia sobre o menor valor entre o preço de venda e a avaliação que ele mesmo faz do imóvel.' },
  { titulo: 'Entrada', texto: 'No financiamento comum (SBPE), a entrada mínima é de 20%. No Minha Casa, Minha Vida, pode cair para 10%.' },
  { titulo: 'FGTS', texto: 'O saldo pode entrar na entrada, abater parcelas ou amortizar o saldo devedor, dentro das regras do fundo.' },
  { titulo: 'Prazo e sistema', texto: 'Na Caixa, o prazo vai até 35 anos. Simule em SAC e em Price: a parcela inicial e o custo total mudam bastante.' },
];

export const PERGUNTAS_SIMULADORES: readonly { q: string; a: string }[] = [
  {
    q: 'Qual banco tem a menor taxa de financiamento imobiliário?',
    a: 'Depende do seu perfil: renda, relacionamento com o banco, valor de entrada e prazo mudam a taxa oferecida. Por isso vale simular em mais de um banco e comparar o Custo Efetivo Total (CET), não só a taxa de juros anunciada.',
  },
  {
    q: 'A simulação já é a aprovação do crédito?',
    a: 'Não. A simulação é uma estimativa. A aprovação depende da análise de crédito do banco e da avaliação do imóvel, que define sobre qual valor o financiamento é calculado.',
  },
  {
    q: 'Quanto preciso de entrada para financiar?',
    a: 'No financiamento comum (SBPE), a entrada mínima é de 20% do valor do imóvel. No Minha Casa, Minha Vida pode cair para 10%, e o subsídio ajuda a cobri-la nas faixas de menor renda.',
  },
  {
    q: 'A Lotus faz a simulação comigo?',
    a: 'Sim. Um especialista da Lotus compara as condições dos bancos com você, junto dos correspondentes bancários parceiros, sem custo adicional.',
  },
];
