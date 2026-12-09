/**
 * Simulador de financiamento imobiliário da Lotus
 * (/lotus-simuladores/simulador-de-financiamento).
 *
 * Pedido da Lotus em 09/12/2026: uma página de simulação em 3 passos, no molde
 * da que construtoras usam (renda e FGTS → onde morar → contato → resultado).
 * Nesta página isso reverte a decisão de 26/08/2026 de não calcular parcela no
 * site (components/CtaSimulacao.tsx). O motivo daquela decisão, número que
 * envelhece e vira expectativa quebrada, é tratado aqui de três jeitos:
 *  1. Toda regra e taxa vem de fonte oficial e tem a data em que foi conferida
 *     (PARAMETROS_CONFERIDOS_EM). Mudou a fonte, troca aqui e a data.
 *  2. A página mostra a regra usada ao lado do número: taxa, prazo, 30%.
 *  3. O resultado se chama estimativa e diz o que fica de fora: seguros,
 *     tarifa, análise de crédito e avaliação do imóvel.
 *
 * FONTES, conferidas em 09/12/2026:
 *  - Faixas de renda, taxas nominais, tetos do imóvel e subsídio do Minha Casa,
 *    Minha Vida: Ministério das Cidades, "Minha Casa, Minha Vida - Linha
 *    Financiada" (página atualizada em 28/10/2026; faixas da Portaria MCID nº
 *    333/2026). A Lotus só atende o Sudeste: vale a coluna "S, SE e CO".
 *    O teto das Faixas 1 e 2 vai de R$ 210 mil a R$ 275 mil conforme o
 *    município (planilha da Caixa, TABELA_MUNICIPIOS_VIGENCIA_01JAN2026.xlsx,
 *    não baixada); a conta usa o maior, e a página diz "conforme a cidade".
 *  - Taxa de mercado, para renda acima do MCMV: taxas médias de outubro de
 *    2026 do Banco Central, modalidade "Financiamento imobiliário com taxas de
 *    mercado - Pós-fixado referenciado em TR" (API olinda, serviço taxaJuros,
 *    TaxasJurosMensalPorMes). São taxas EFETIVAS ao ano, sem a TR. A conta usa
 *    a mediana dos cinco bancos de /lotus-simuladores.
 *  - Prazo de até 35 anos, que diminui com a idade; quota de financiamento de
 *    até 90%; SAC e PRICE; TR como indexador do FGTS e do MCMV: Caixa,
 *    "Perguntas frequentes - novos financiamentos".
 *  - Parcela de até 30% da renda bruta e entrada mínima de 20% no SBPE: guia
 *    do blog "Como financiar a compra do seu primeiro imóvel" e
 *    lib/simuladores.ts (mesmas regras, conferidas em outubro de 2026).
 *  - 3 anos de trabalho sob o regime do FGTS, somando empregos, para usar o
 *    saldo na compra: Lei 8.036/1990 e Manual FGTS Moradia Própria da Caixa
 *    (item 4.3.1.1). A mesma pergunta decide a taxa de cotista.
 *  - FGTS só em imóvel de até R$ 2,25 milhões: Conselho Curador do FGTS, em
 *    26/11/2025 (Agência Brasil), no mesmo valor do teto do SFH que o CMN
 *    subiu de R$ 1,5 milhão em outubro de 2025.
 *  - Idade + prazo até 80 anos e 6 meses: regra de mercado (seguro MIP),
 *    citada pelos bancos; a página da Caixa só diz que o prazo "varia de acordo
 *    com (...) a idade do proponente".
 *
 * Módulo puro: o componente (navegador), a página (servidor) e o teste
 * importam daqui.
 */

export const PARAMETROS_CONFERIDOS_EM = '2026-12-09';

/** Parte da renda bruta que pode ir para a parcela. */
export const COMPROMETIMENTO_MAXIMO = 0.3;
/** 35 anos. */
export const PRAZO_MAXIMO_MESES = 420;
/** Idade de quem é mais velho na compra + prazo: até 80 anos e 6 meses. */
export const IDADE_LIMITE_MESES = 80 * 12 + 6;
export const IDADE_MINIMA_MESES = 18 * 12;
/**
 * Parte do imóvel que o banco financia no cenário da página: 80%, com 20% de
 * entrada, a entrada mínima do financiamento comum. No MCMV ela pode ser menor,
 * e a página diz isso; com 20% a conta vale para as duas linhas.
 */
export const COTA_DE_REFERENCIA = 0.8;
/** Valor máximo do imóvel em que o saldo do FGTS pode ser usado. */
export const TETO_DO_FGTS = 2_250_000;

export type LinhaDeCredito = {
  /** Nome curto da linha, como aparece no resultado. */
  nome: string;
  /** Renda bruta mensal máxima da linha, inclusive. */
  rendaAte: number;
  /** Juros ao ano, em %, para quem tem 3 anos de FGTS e para quem não tem. */
  taxaCotista: number;
  taxaNaoCotista: number;
  /** nominal: a do Ministério (÷ 12 ao mês). efetiva: a do Banco Central. */
  tipoDeTaxa: 'nominal' | 'efetiva';
  /** Valor máximo do imóvel na linha; null quando não há teto. */
  tetoDoImovel: number | null;
  /** Quando o teto depende da cidade: o menor deles. */
  tetoMinimo?: number;
  /** Subsídio máximo (desconto do governo), quando a linha tem. */
  subsidioAte: number | null;
};

const MCMV = 'Minha Casa, Minha Vida';

/** Linhas do MCMV, em ordem de renda. Fonte: Ministério das Cidades (ver o topo). */
export const LINHAS_MCMV: readonly LinhaDeCredito[] = [
  { nome: `${MCMV}, Faixa 1`, rendaAte: 2160, taxaCotista: 4.25, taxaNaoCotista: 4.75, tipoDeTaxa: 'nominal', tetoDoImovel: 275_000, tetoMinimo: 210_000, subsidioAte: 55_000 },
  { nome: `${MCMV}, Faixa 1`, rendaAte: 2850, taxaCotista: 4.5, taxaNaoCotista: 5, tipoDeTaxa: 'nominal', tetoDoImovel: 275_000, tetoMinimo: 210_000, subsidioAte: 55_000 },
  { nome: `${MCMV}, Faixa 1`, rendaAte: 3200, taxaCotista: 4.75, taxaNaoCotista: 5.25, tipoDeTaxa: 'nominal', tetoDoImovel: 275_000, tetoMinimo: 210_000, subsidioAte: 55_000 },
  { nome: `${MCMV}, Faixa 2`, rendaAte: 3500, taxaCotista: 5, taxaNaoCotista: 5.5, tipoDeTaxa: 'nominal', tetoDoImovel: 275_000, tetoMinimo: 210_000, subsidioAte: 55_000 },
  { nome: `${MCMV}, Faixa 2`, rendaAte: 4000, taxaCotista: 5.5, taxaNaoCotista: 6, tipoDeTaxa: 'nominal', tetoDoImovel: 275_000, tetoMinimo: 210_000, subsidioAte: 55_000 },
  { nome: `${MCMV}, Faixa 2`, rendaAte: 5000, taxaCotista: 6.5, taxaNaoCotista: 7, tipoDeTaxa: 'nominal', tetoDoImovel: 275_000, tetoMinimo: 210_000, subsidioAte: 55_000 },
  { nome: `${MCMV}, Faixa 3`, rendaAte: 9600, taxaCotista: 7.66, taxaNaoCotista: 8.16, tipoDeTaxa: 'nominal', tetoDoImovel: 400_000, subsidioAte: null },
  { nome: `${MCMV}, Faixa 4 (Classe Média)`, rendaAte: 13_000, taxaCotista: 10, taxaNaoCotista: 10, tipoDeTaxa: 'nominal', tetoDoImovel: 600_000, subsidioAte: null },
];

/**
 * Taxas médias de outubro de 2026 (Banco Central), dos cinco bancos da página
 * Financiamento e bancos. Para atualizar: trocar os números, o mês e a data
 * de PARAMETROS_CONFERIDOS_EM; a mediana sai sozinha.
 */
export const TAXAS_DE_MERCADO = {
  mes: 'outubro de 2026',
  bancos: [
    { banco: 'Caixa', taxa: 11.97 },
    { banco: 'Itaú', taxa: 12.22 },
    { banco: 'Bradesco', taxa: 12.27 },
    { banco: 'Santander', taxa: 12.32 },
    { banco: 'Banco do Brasil', taxa: 14.42 },
  ],
} as const;

export function mediana(valores: readonly number[]): number {
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2;
}

const TAXA_DE_MERCADO = mediana(TAXAS_DE_MERCADO.bancos.map((b) => b.taxa));

export const LINHA_DE_MERCADO: LinhaDeCredito = {
  nome: 'Financiamento com taxa de mercado',
  rendaAte: Number.POSITIVE_INFINITY,
  taxaCotista: TAXA_DE_MERCADO,
  taxaNaoCotista: TAXA_DE_MERCADO,
  tipoDeTaxa: 'efetiva',
  tetoDoImovel: null,
  subsidioAte: null,
};

/** A linha de crédito de uma renda bruta mensal. */
export function linhaDaRenda(renda: number): LinhaDeCredito {
  return LINHAS_MCMV.find((l) => renda <= l.rendaAte) ?? LINHA_DE_MERCADO;
}

export function taxaAnual(linha: LinhaDeCredito, tresAnosDeFgts: boolean): number {
  return tresAnosDeFgts ? linha.taxaCotista : linha.taxaNaoCotista;
}

export function taxaMensal(linha: LinhaDeCredito, tresAnosDeFgts: boolean): number {
  const anual = taxaAnual(linha, tresAnosDeFgts) / 100;
  return linha.tipoDeTaxa === 'nominal' ? anual / 12 : Math.pow(1 + anual, 1 / 12) - 1;
}

/* ------------------------------------------------------------------ */
/* Datas e valores digitados                                           */
/* ------------------------------------------------------------------ */

export type DataSimples = { ano: number; mes: number; dia: number };

/** "12031990" ou "12/03/1990" → "12/03/1990", conforme a pessoa digita. */
export function mascararData(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** "dd/mm/aaaa" de uma data que existe, a partir de 1900; senão null. */
export function lerData(texto: string): DataSimples | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [dia, mes, ano] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (ano < 1900 || d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return { ano, mes, dia };
}

/** Meses completos de vida em `hoje` (pela data local do navegador). */
export function idadeEmMeses(n: DataSimples, hoje: Date): number {
  let meses = (hoje.getFullYear() - n.ano) * 12 + (hoje.getMonth() + 1 - n.mes);
  if (hoje.getDate() < n.dia) meses -= 1;
  return meses;
}

/** Agrupa milhares: "1250000" → "1.250.000". */
function agrupar(inteiro: number): string {
  return String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Valor em reais inteiros, conforme a pessoa digita: "8500" → "8.500". */
export function mascararReais(texto: string): string {
  const d = texto.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
  return d ? agrupar(Number(d)) : '';
}

/** O número de um valor mascarado; vazio vira 0. */
export function lerReais(texto: string): number {
  const d = texto.replace(/\D/g, '');
  return d ? Number(d) : 0;
}

/** "R$ 3.900". */
export function emReais(valor: number): string {
  return `R$ ${agrupar(Math.round(valor))}`;
}

/** "R$ 455 mil", "R$ 1,25 milhão", "R$ 2 milhões". Arredonda para baixo. */
export function emMilhares(valor: number): string {
  if (valor < 1_000_000) return `R$ ${agrupar(Math.floor(valor / 1000))} mil`;
  const milhoes = Math.floor(valor / 10_000) / 100;
  const texto = String(milhoes).replace('.', ',');
  return `R$ ${texto} ${milhoes < 2 ? 'milhão' : 'milhões'}`;
}

/** "7,66%". */
export function emPercentual(taxa: number): string {
  return `${String(taxa).replace('.', ',')}%`;
}

/* ------------------------------------------------------------------ */
/* A conta                                                             */
/* ------------------------------------------------------------------ */

export type EntradaDaSimulacao = {
  /** Renda bruta mensal da família, em reais. */
  rendaMensal: number;
  /** De quem é mais velho na compra: a idade define o prazo. */
  nascimento: DataSimples;
  /** 3 anos ou mais de carteira assinada, somando empregos. */
  tresAnosDeFgts: boolean;
  /** Saldo do FGTS; só entra na conta com os 3 anos. */
  saldoFgts: number;
};

export type ResultadoDaSimulacao =
  | { ok: false; motivo: 'renda' | 'menor-de-idade' | 'idade' }
  | {
      ok: true;
      linha: LinhaDeCredito;
      taxaAnual: number;
      prazoMeses: number;
      /** Os valores abaixo já vêm arredondados como a página mostra. */
      financiamento: number;
      valorDoImovel: number;
      entrada: number;
      /** Quanto da entrada o FGTS cobre. */
      fgtsNaEntrada: number;
      /** SAC: a primeira parcela é a maior, e a última, a menor. Sem seguros e TR. */
      primeiraParcela: number;
      ultimaParcela: number;
      /** O imóvel bateu no teto da faixa do MCMV. */
      limitadoPeloTeto: boolean;
      /** O teto do FGTS mudou a conta: o imóvel parou nele ou passou dele sem o FGTS. */
      fgtsLimitadoPeloTeto: boolean;
    };

const paraBaixo = (valor: number) => Math.max(0, Math.floor(valor / 1000) * 1000);

/**
 * Quanto o banco financia com a renda, e o imóvel que isso compra.
 *
 * 1. Prazo: 35 anos, ou menos se a idade + prazo passar de 80 anos e meio.
 * 2. Financiamento: o maior valor cuja primeira parcela no SAC (amortização +
 *    juros do primeiro mês) cabe em 30% da renda.
 * 3. Imóvel: o financiamento com 20% de entrada; se o FGTS passar disso, ele
 *    todo vira entrada e o imóvel cresce junto, até o teto do FGTS. Imóvel
 *    acima desse teto sai sem o FGTS.
 * 4. Teto da faixa do MCMV: o imóvel para nele.
 * 5. Imóvel parado num teto (do MCMV ou do FGTS): o FGTS que sobrar diminui o
 *    financiamento.
 */
export function simular(e: EntradaDaSimulacao, hoje: Date): ResultadoDaSimulacao {
  if (!(e.rendaMensal > 0)) return { ok: false, motivo: 'renda' };
  const idade = idadeEmMeses(e.nascimento, hoje);
  if (idade < IDADE_MINIMA_MESES) return { ok: false, motivo: 'menor-de-idade' };
  const prazoMeses = Math.min(PRAZO_MAXIMO_MESES, IDADE_LIMITE_MESES - idade);
  if (prazoMeses < 1) return { ok: false, motivo: 'idade' };

  const linha = linhaDaRenda(e.rendaMensal);
  const i = taxaMensal(linha, e.tresAnosDeFgts);
  const saldo = e.tresAnosDeFgts ? Math.max(0, e.saldoFgts) : 0;

  const pelaRenda = paraBaixo((e.rendaMensal * COMPROMETIMENTO_MAXIMO) / (1 / prazoMeses + i));
  const passouDoTetoDoFgts = saldo > 0 && pelaRenda + saldo > TETO_DO_FGTS;
  let imovel = Math.max(pelaRenda / COTA_DE_REFERENCIA, Math.min(pelaRenda + saldo, TETO_DO_FGTS));
  const fgts = imovel > TETO_DO_FGTS ? 0 : saldo;
  const limitadoPeloTeto = linha.tetoDoImovel !== null && imovel > linha.tetoDoImovel;
  if (limitadoPeloTeto) imovel = linha.tetoDoImovel as number;
  const valorDoImovel = paraBaixo(imovel);
  const financiamento = Math.min(
    pelaRenda,
    paraBaixo(valorDoImovel * COTA_DE_REFERENCIA),
    limitadoPeloTeto || passouDoTetoDoFgts ? paraBaixo(valorDoImovel - fgts) : pelaRenda,
  );
  const entrada = valorDoImovel - financiamento;
  // Com o teto do MCMV, quem limitou o imóvel foi ele, não o do FGTS.
  const fgtsLimitadoPeloTeto = passouDoTetoDoFgts && !limitadoPeloTeto;

  return {
    ok: true,
    linha,
    taxaAnual: taxaAnual(linha, e.tresAnosDeFgts),
    prazoMeses,
    financiamento,
    valorDoImovel,
    entrada,
    fgtsNaEntrada: Math.min(fgts, entrada),
    primeiraParcela: Math.round(financiamento * (1 / prazoMeses + i)),
    ultimaParcela: Math.round((financiamento / prazoMeses) * (1 + i)),
    limitadoPeloTeto,
    fgtsLimitadoPeloTeto,
  };
}

/** "35 anos", "21 anos e 6 meses". */
export function prazoEmTexto(meses: number): string {
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const a = anos ? `${anos} ${anos === 1 ? 'ano' : 'anos'}` : '';
  const m = resto ? `${resto} ${resto === 1 ? 'mês' : 'meses'}` : '';
  return [a, m].filter(Boolean).join(' e ');
}
