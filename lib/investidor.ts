/**
 * Página do investidor (/lotus-investidor): os estudos de rentabilidade dos
 * lançamentos, uma edição por mês.
 *
 * Pedido da Lotus em 21/12/2026, a partir do modelo "Página do investidor ·
 * Lotus" (Claude Design). Quem faz os estudos é a equipe da Lotus. Eles moram
 * na Dash (tabelas investidor_edicoes e investidor_estudos) e chegam ao site
 * pelas views portal_investidor_edicoes e portal_investidor_estudos, que só
 * trazem edição publicada (pedido ao dev da Dash de 21/12/2026). Nome,
 * construtora, bairro, estágio e preço de cada lançamento saem da vitrine
 * (getLancamentosList), como no resto do site.
 *
 * Duas regras da Lotus moram aqui:
 *  - só entra lançamento com estudo completo: linha com número faltando ou
 *    fora do lugar fica de fora inteira, para nada ir ao ar em branco;
 *  - só entra lançamento que está na vitrine ("Publicar no site" ligado).
 *
 * Módulo puro: lê as linhas cruas, monta a página e formata os números. Quem
 * busca no banco é lib/investidor-dados.ts.
 */
import { SEM_PRECO } from './preco-sob-consulta';

/* ------------------------------------------------------------------ */
/* O que vem da Dash                                                   */
/* ------------------------------------------------------------------ */

export type Perfil = 'valorizacao' | 'renda' | 'short_stay';

/** Rótulo de cada perfil na página, o mesmo do modelo. */
export const PERFIS: Record<Perfil, string> = {
  valorizacao: 'Valorização na obra',
  renda: 'Renda com aluguel',
  short_stay: 'Short stay',
};

export const CENARIOS = ['conservador', 'base', 'otimista'] as const;
export type NomeDoCenario = (typeof CENARIOS)[number];

/** TIR e aluguel em % ao ano, valorização em % até a entrega, lucro em reais. */
export type Cenario = { tir: number; valorizacao: number; aluguel: number; lucro: number };

export type Edicao = {
  id: string;
  /** "2026-12" */
  mes: string;
  /** "2026-12-21"; null quando a Dash não informou. */
  publicadaEm: string | null;
  proximaAtualizacao: string | null;
  /** O que mudou nesta edição, para o histórico. */
  resumo: string;
};

export type Estudo = {
  edicaoId: string;
  /** Id da linha do lançamento na Dash (não o slug da vitrine). */
  lancamentoId: string;
  perfil: Perfil;
  /** "2027-12": o mês de entrega que o estudo usou. */
  entrega: string;
  cenarios: Record<NomeDoCenario, Cenario>;
  premissas: {
    precoM2Tabela: number;
    precoM2Prontos: number;
    /** Reais por mês. */
    aluguelMedio: number;
    /** % ao ano. */
    inccAoAno: number;
    /** % do valor de venda. */
    custosDeRevenda: number;
    /** Meses da média de valorização do bairro no cenário base; null quando a Dash não informou. */
    mesesDaMedia: number | null;
  };
  fluxo: {
    entradaPct: number;
    entradaValor: number;
    parcelas: number;
    parcelaValor: number;
    reforcos: number;
    reforcoValor: number;
    chavesPct: number;
    chavesValor: number;
  };
  /** "O que mudou desde o mês passado"; vazio na primeira edição do lançamento. */
  oQueMudou: string;
};

type Linha = Record<string, unknown>;

const ehLinha = (v: unknown): v is Linha => typeof v === 'object' && v !== null;

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Número finito, venha como número ou como texto (o PostgREST manda `numeric` grande como texto). */
function numero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** "2026-12" a partir de uma data da Dash ("2026-12-01" ou timestamp). */
function mesDe(v: unknown): string | null {
  const t = texto(v);
  return /^\d{4}-(0[1-9]|1[0-2])/.test(t) ? t.slice(0, 7) : null;
}

/**
 * "2026-12-21" a partir de uma data da Dash. Timestamp vira o dia de Brasília:
 * cortar o texto daria o dia em UTC, um a mais para o que saiu à noite.
 */
function diaDe(v: unknown): string | null {
  const t = texto(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  if (!/^\d{4}-\d{2}-\d{2}T/.test(t)) return null;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function lerEdicao(linha: unknown): Edicao | null {
  if (!ehLinha(linha)) return null;
  const id = texto(linha.id);
  const mes = mesDe(linha.mes);
  if (!id || !mes) return null;
  return {
    id,
    mes,
    publicadaEm: diaDe(linha.publicada_em),
    proximaAtualizacao: diaDe(linha.proxima_atualizacao),
    resumo: texto(linha.resumo),
  };
}

const ehPerfil = (v: string): v is Perfil => Object.hasOwn(PERFIS, v);

/**
 * Uma linha de portal_investidor_estudos, ou null se faltar qualquer número
 * da página ou se algum estiver fora do lugar (preço zerado, percentual acima
 * de 100, número de parcelas quebrado). Linha pela metade não vai ao ar.
 */
export function lerEstudo(linha: unknown): Estudo | null {
  if (!ehLinha(linha)) return null;
  const n = (coluna: string) => numero(linha[coluna]);
  const positivo = (coluna: string) => {
    const v = n(coluna);
    return v !== null && v > 0 ? v : null;
  };
  const naoNegativo = (coluna: string) => {
    const v = n(coluna);
    return v !== null && v >= 0 ? v : null;
  };
  const percentualDoPreco = (coluna: string) => {
    const v = n(coluna);
    return v !== null && v >= 0 && v <= 100 ? v : null;
  };
  const quantidade = (coluna: string) => {
    const v = n(coluna);
    return v !== null && Number.isInteger(v) && v >= 0 ? v : null;
  };
  const cenario = (nome: NomeDoCenario): Cenario | null => {
    const tir = n(`tir_${nome}`);
    const valorizacao = n(`valorizacao_${nome}`);
    const aluguel = naoNegativo(`aluguel_${nome}`);
    const lucro = n(`lucro_${nome}`);
    return tir === null || valorizacao === null || aluguel === null || lucro === null
      ? null
      : { tir, valorizacao, aluguel, lucro };
  };

  const edicaoId = texto(linha.edicao_id);
  const lancamentoId = texto(linha.lancamento_id);
  const perfil = texto(linha.perfil);
  const entrega = mesDe(linha.entrega_prevista);
  const conservador = cenario('conservador');
  const base = cenario('base');
  const otimista = cenario('otimista');
  const premissas = {
    precoM2Tabela: positivo('preco_m2_tabela'),
    precoM2Prontos: positivo('preco_m2_prontos'),
    aluguelMedio: positivo('aluguel_medio'),
    inccAoAno: n('incc_aa'),
    custosDeRevenda: percentualDoPreco('custos_revenda'),
  };
  const fluxo = {
    entradaPct: percentualDoPreco('entrada_pct'),
    entradaValor: naoNegativo('entrada_valor'),
    parcelas: quantidade('parcelas_qtd'),
    parcelaValor: naoNegativo('parcela_valor'),
    reforcos: quantidade('reforcos_qtd'),
    reforcoValor: naoNegativo('reforco_valor'),
    chavesPct: percentualDoPreco('chaves_pct'),
    chavesValor: naoNegativo('chaves_valor'),
  };
  const mesesDaMedia = linha.meses_media == null ? null : quantidade('meses_media');

  if (!edicaoId || !lancamentoId || !ehPerfil(perfil) || !entrega) return null;
  if (!conservador || !base || !otimista) return null;
  if (Object.values(premissas).some((v) => v === null) || Object.values(fluxo).some((v) => v === null)) return null;
  // Coluna preenchida com lixo não vira "sem informação": a linha sai inteira.
  if (linha.meses_media != null && !mesesDaMedia) return null;

  return {
    edicaoId,
    lancamentoId,
    perfil,
    entrega,
    cenarios: { conservador, base, otimista },
    premissas: { ...(premissas as Record<keyof typeof premissas, number>), mesesDaMedia },
    fluxo: fluxo as Record<keyof typeof fluxo, number>,
    oQueMudou: texto(linha.o_que_mudou),
  };
}

/* ------------------------------------------------------------------ */
/* A página                                                            */
/* ------------------------------------------------------------------ */

/** O que a página usa de cada lançamento da vitrine (LancamentoListItem). */
export type LancamentoDaVitrine = {
  /** Slug da landing: é assim que a vitrine identifica o lançamento. */
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  stage: string;
  builder: string;
  price: string | null;
  href: string | null;
};

export type LancamentoComEstudo = {
  lancamento: LancamentoDaVitrine;
  estudo: Estudo;
  /** TIR do cenário base menos a da edição anterior, em pontos percentuais; null sem estudo anterior. */
  variacaoDaTir: number | null;
};

export type PaginaDoInvestidor = {
  /** A edição mostrada: a mais recente com estudo de lançamento da vitrine; null antes da primeira. */
  edicao: Edicao | null;
  /** A edição anterior à mostrada, para a seta da TIR e o "o que mudou desde". */
  anterior: Edicao | null;
  lancamentos: LancamentoComEstudo[];
  /** Edições com estudo, da mostrada para trás. */
  historico: Edicao[];
};

const SEM_EDICAO: PaginaDoInvestidor = { edicao: null, anterior: null, lancamentos: [], historico: [] };

/** Uma casa decimal, para a variação não sair como 0,30000000000000004. */
const arredondar = (n: number) => Math.round(n * 10) / 10;

/**
 * Junta as edições, os estudos e a vitrine.
 *
 * O estudo aponta para o lançamento pelo id da linha na Dash, e a vitrine
 * identifica cada lançamento pelo slug da landing (LancamentoListItem.id):
 * `slugDoLancamento` faz a ponte, com a mesma regra de slug da vitrine. A
 * comparação com a edição anterior usa o id da Dash, que não muda quando o
 * nome ou a landing mudam.
 */
export function montarPagina(
  edicoes: Edicao[],
  estudos: Estudo[],
  vitrine: LancamentoDaVitrine[],
  slugDoLancamento: ReadonlyMap<string, string>,
): PaginaDoInvestidor {
  const porSlug = new Map(vitrine.map((l) => [l.id, l]));
  const naVitrine = (estudo: Estudo) => {
    const slug = slugDoLancamento.get(estudo.lancamentoId);
    return slug === undefined ? undefined : porSlug.get(slug);
  };
  // Um estudo por lançamento em cada edição (a Dash garante; aqui só não duplica card).
  const estudosDa = (edicao: Edicao) => [
    ...new Map(estudos.filter((e) => e.edicaoId === edicao.id).map((e) => [e.lancamentoId, e])).values(),
  ];
  const comEstudo = [...edicoes].sort((a, b) => b.mes.localeCompare(a.mes)).filter((ed) => estudosDa(ed).length > 0);
  const posicao = comEstudo.findIndex((ed) => estudosDa(ed).some((e) => naVitrine(e)));
  if (posicao < 0) return SEM_EDICAO;

  const edicao = comEstudo[posicao];
  const anterior = comEstudo[posicao + 1] ?? null;
  const tirAnterior = new Map((anterior ? estudosDa(anterior) : []).map((e) => [e.lancamentoId, e.cenarios.base.tir]));
  // Duas linhas da Dash com a mesma landing viram um cartão só, o do primeiro estudo.
  const jaNaPagina = new Set<string>();
  const lancamentos = estudosDa(edicao)
    .flatMap((estudo) => {
      const lancamento = naVitrine(estudo);
      if (!lancamento || jaNaPagina.has(lancamento.id)) return [];
      jaNaPagina.add(lancamento.id);
      const antes = tirAnterior.get(estudo.lancamentoId);
      return [{ lancamento, estudo, variacaoDaTir: antes === undefined ? null : arredondar(estudo.cenarios.base.tir - antes) }];
    })
    .sort((a, b) => a.lancamento.name.localeCompare(b.lancamento.name, 'pt-BR'));

  return { edicao, anterior, lancamentos, historico: comEstudo.slice(posicao) };
}

/* ------------------------------------------------------------------ */
/* Formatos                                                            */
/* ------------------------------------------------------------------ */

const UMA_CASA = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ATE_UMA_CASA = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const INTEIRO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "12,3%" */
export const emPercentual = (n: number) => `${UMA_CASA.format(n)}%`;
/** "12,3% a.a." */
export const emPercentualAoAno = (n: number) => `${emPercentual(n)} a.a.`;
/** "R$ 401.489" */
export const emReais = (n: number) => `R$ ${INTEIRO.format(n)}`;

/** "dezembro de 2026" a partir de "2026-12". */
export function mesPorExtenso(mes: string): string {
  const [ano, m] = mes.split('-');
  return `${MESES[Number(m) - 1]} de ${ano}`;
}

/** "12/2027", como a entrega aparece nos cartões. */
export function mesNumerico(mes: string): string {
  const [ano, m] = mes.split('-');
  return `${m}/${ano}`;
}

/** "2027-01" a partir de "2026-12". */
export function mesSeguinte(mes: string): string {
  const [ano, m] = mes.split('-').map(Number);
  return m === 12 ? `${ano + 1}-01` : `${ano}-${String(m + 1).padStart(2, '0')}`;
}

/** "21/12/2026" a partir de "2026-12-21". */
export function dataCompleta(dia: string): string {
  return dia.split('-').reverse().join('/');
}

/** "21/12" a partir de "2026-12-21". */
export function diaEMes(dia: string): string {
  return dataCompleta(dia).slice(0, 5);
}

/** A coluna "vs. mês anterior" do comparativo. */
export function variacaoEmTexto(pp: number | null): string {
  if (pp === null) return 'novo';
  if (pp === 0) return '= estável';
  return `${pp > 0 ? '↑' : '↓'} ${UMA_CASA.format(Math.abs(pp))} p.p.`;
}

const comMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------------ */
/* O que cada parte da página mostra                                   */
/* ------------------------------------------------------------------ */

export type ItemRotulado = { rotulo: string; valor: string };

/** Cartão do lançamento e o estudo completo dele, já em texto (vai para o componente do navegador). */
export type CartaoDoEstudo = {
  id: string;
  nome: string;
  href: string | null;
  perfil: string;
  estagio: string;
  /** "Santa Angela · Medeiros · Entrega 12/2027" */
  apoio: string;
  /** Cenário base. */
  valorizacao: string;
  aluguel: string;
  tir: string;
  /** "A partir de R$ 401.488" ou "Valor a consultar". */
  preco: string;
  cenarios: {
    nome: string;
    descricao: string;
    tir: string;
    valorizacao: string;
    aluguel: string;
    lucro: string;
    destaque: boolean;
  }[];
  premissas: ItemRotulado[];
  fluxo: ItemRotulado[];
  /** null na primeira edição do lançamento ou quando a Dash não escreveu nada. */
  oQueMudou: { desde: string; texto: string } | null;
};

function descricaoDoCenario(nome: NomeDoCenario, mesesDaMedia: number | null): string {
  if (nome === 'conservador') return 'Valorização abaixo da média do bairro e vacância maior no aluguel.';
  if (nome === 'otimista') return 'Região mantém o ritmo de valorização dos melhores períodos recentes.';
  return mesesDaMedia
    ? `Valorização igual à média dos últimos ${mesesDaMedia} meses no bairro, segundo o Mapa Lotus.`
    : 'Valorização igual à média recente do bairro, segundo o Mapa Lotus.';
}

const parcelasEmTexto = (quantas: number, valor: number, nenhuma: string) =>
  quantas === 0 ? nenhuma : `${quantas}x ${emReais(valor)}`;

export function cartoesDosEstudos({ lancamentos, anterior }: PaginaDoInvestidor): CartaoDoEstudo[] {
  return lancamentos.map(({ lancamento: l, estudo: e }) => {
    const { premissas: p, fluxo: f } = e;
    const base = e.cenarios.base;
    return {
      id: l.id,
      nome: l.name,
      href: l.href,
      perfil: PERFIS[e.perfil],
      estagio: l.stage,
      apoio: [l.builder, l.neighborhood, `Entrega ${mesNumerico(e.entrega)}`].filter(Boolean).join(' · '),
      valorizacao: emPercentual(base.valorizacao),
      aluguel: emPercentual(base.aluguel),
      tir: emPercentual(base.tir),
      preco: l.price ? `A partir de ${l.price}` : SEM_PRECO,
      cenarios: CENARIOS.map((nome) => ({
        nome: comMaiuscula(nome),
        descricao: descricaoDoCenario(nome, p.mesesDaMedia),
        tir: emPercentualAoAno(e.cenarios[nome].tir),
        valorizacao: emPercentual(e.cenarios[nome].valorizacao),
        aluguel: emPercentual(e.cenarios[nome].aluguel),
        lucro: emReais(e.cenarios[nome].lucro),
        destaque: nome === 'base',
      })),
      premissas: [
        { rotulo: 'Preço do m² na tabela', valor: emReais(p.precoM2Tabela) },
        { rotulo: 'Preço do m² de prontos na região', valor: emReais(p.precoM2Prontos) },
        { rotulo: 'Aluguel médio de imóveis semelhantes', valor: `${emReais(p.aluguelMedio)}/mês` },
        { rotulo: 'Correção do saldo (INCC)', valor: emPercentualAoAno(p.inccAoAno) },
        { rotulo: 'Custos de revenda e impostos', valor: emPercentual(p.custosDeRevenda) },
      ],
      fluxo: [
        { rotulo: 'Entrada', valor: `${ATE_UMA_CASA.format(f.entradaPct)}% · ${emReais(f.entradaValor)}` },
        { rotulo: 'Parcelas mensais na obra', valor: parcelasEmTexto(f.parcelas, f.parcelaValor, 'Sem parcelas') },
        { rotulo: 'Reforços anuais', valor: parcelasEmTexto(f.reforcos, f.reforcoValor, 'Sem reforços') },
        { rotulo: 'Saldo nas chaves', valor: `${ATE_UMA_CASA.format(f.chavesPct)}% · ${emReais(f.chavesValor)}` },
      ],
      oQueMudou: anterior && e.oQueMudou ? { desde: mesPorExtenso(anterior.mes), texto: e.oQueMudou } : null,
    };
  });
}

export type LinhaDoComparativo = {
  nome: string;
  href: string | null;
  /** "Medeiros · Entrega 12/2027" */
  apoio: string;
  perfil: string;
  precoM2: string;
  valorizacao: string;
  aluguel: string;
  tir: string;
  variacao: string;
};

/** O comparativo do mês: valores do cenário base, um lançamento por linha. */
export function linhasDoComparativo({ lancamentos }: PaginaDoInvestidor): LinhaDoComparativo[] {
  return lancamentos.map(({ lancamento: l, estudo: e, variacaoDaTir }) => ({
    nome: l.name,
    href: l.href,
    apoio: [l.neighborhood, `Entrega ${mesNumerico(e.entrega)}`].filter(Boolean).join(' · '),
    perfil: PERFIS[e.perfil],
    precoM2: emReais(e.premissas.precoM2Tabela),
    valorizacao: emPercentual(e.cenarios.base.valorizacao),
    aluguel: emPercentual(e.cenarios.base.aluguel),
    tir: emPercentualAoAno(e.cenarios.base.tir),
    variacao: variacaoEmTexto(variacaoDaTir),
  }));
}

/** O quadro "O estudo deste mês" no topo: vazio antes da primeira edição. */
export function resumoDaEdicao({ edicao, lancamentos }: PaginaDoInvestidor): ItemRotulado[] {
  if (!edicao || lancamentos.length === 0) return [];
  const base = lancamentos.map((l) => l.estudo.cenarios.base);
  const itens = [
    { rotulo: 'Lançamentos analisados', valor: String(lancamentos.length) },
    { rotulo: 'TIR média, cenário base', valor: emPercentualAoAno(base.reduce((s, c) => s + c.tir, 0) / base.length) },
    { rotulo: 'Maior valorização projetada', valor: emPercentual(Math.max(...base.map((c) => c.valorizacao))) },
  ];
  if (edicao.proximaAtualizacao) itens.push({ rotulo: 'Próxima atualização', valor: diaEMes(edicao.proximaAtualizacao) });
  return itens;
}

export type ItemDoHistorico = { mes: string; nota: string; atual: boolean };

/** Uma linha por edição publicada, da atual para trás. */
export function linhasDoHistorico({ historico }: PaginaDoInvestidor): ItemDoHistorico[] {
  return historico.map((ed, i) => ({
    mes: comMaiuscula(mesPorExtenso(ed.mes)),
    nota: i === 0 ? ['Edição atual.', ed.resumo].filter(Boolean).join(' ') : ed.resumo,
    atual: i === 0,
  }));
}
