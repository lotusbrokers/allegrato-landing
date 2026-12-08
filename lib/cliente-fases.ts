/**
 * Fase 3 do Site do Cliente: as páginas de Proposta e de Acompanhamento, e
 * quando cada uma existe. Regras puras, sem banco: a rota lê o negócio do
 * Jurídico (lib/cliente-banco) e passa por aqui antes de desenhar qualquer
 * coisa. O que uma fase ainda não liberou nem chega ao navegador, porque a
 * página só recebe o que estas funções devolvem.
 *
 *   Seleção        sempre (Fase 1).
 *   Proposta       só depois que a proposta existe no negócio da Dash, e
 *                  enquanto ela não for arquivada.
 *   Acompanhamento só depois que a proposta entra em "Assinadas". Antes disso
 *                  a rota responde só "ainda não liberado", sem dado nenhum.
 *
 * Só o cliente vê as duas. Convidado e link de convite não têm essas páginas:
 * nem valor, nem arquivo, nem etapa (a função do banco também não manda nada a
 * eles; aqui é a segunda trava, como em lib/cliente-permissoes).
 *
 * Os nomes das etapas são os da Dash, com os ajustes aprovados em 16/11/2026:
 * "A receber" e "Recebido" (comissão) viram "Compra concluída", e o "Termo de
 * comissionamento" do lançamento aparece só como "Contrato". A obra do
 * lançamento fica fora.
 */
import type { ArquivoDoNegocio, DocumentoDoCliente, EstadoDaProposta, NegocioDoCliente, Papel, ResponsavelPelaEtapa } from './cliente-tipos';

export type SituacaoDoPasso = 'feito' | 'agora' | 'falta';

export type Passo = {
  chave: string;
  titulo: string;
  nota: string | null;
  situacao: SituacaoDoPasso;
  /** YYYY-MM-DD: quando aconteceu (passo feito ou atual). */
  data: string | null;
  /** YYYY-MM-DD previsto, só no passo atual. */
  previsto: string | null;
  /** "Agora está com a Lotus." etc., só no passo atual. */
  comQuem: string | null;
  /** O passo espera documentos do cliente: o aviso leva à lista deles. */
  esperaDocumentos: boolean;
};

/** Um arquivo do negócio como a página mostra. Sem link, a nota diz quando ele aparece. */
export type ArquivoNaPagina = { arquivo: ArquivoDoNegocio; titulo: string; href: string | null; nota: string | null };

/** Os documentos pedidos ao cliente, e o endereço do portal da Dash para enviar. */
export type DocumentosNaPagina = { lista: DocumentoDoCliente[]; faltam: number; portal: string | null };

export type PaginaDaProposta =
  | { tipo: 'nao_existe' }
  | {
      tipo: 'proposta';
      imovel: string;
      valorProposto: number | null;
      entrada: number | null;
      financiamento: { banco: string | null; valor: number | null } | null;
      passos: Passo[];
      arquivos: ArquivoNaPagina[];
      documentos: DocumentosNaPagina | null;
      /** A proposta foi assinada: a página mostra o aviso e o botão para o acompanhamento. */
      acompanhamentoLiberado: boolean;
    };

export type PaginaDoAcompanhamento =
  | { tipo: 'nao_existe' }
  | { tipo: 'aguardando' }
  | { tipo: 'acompanhamento'; imovel: string; negocio: string; passos: Passo[]; arquivos: ArquivoNaPagina[]; documentos: DocumentosNaPagina | null };

// --- Quando cada página existe ----------------------------------------------

export function propostaExiste(n: NegocioDoCliente | null): n is NegocioDoCliente {
  return n !== null && n.estado !== 'arquivadas';
}

export function acompanhamentoLiberado(n: NegocioDoCliente | null): boolean {
  return propostaExiste(n) && n.estado === 'assinadas';
}

/**
 * O arquivo pode ser aberto por este papel agora? Só o cliente, só arquivo que
 * existe no negócio, e só o da fase já liberada: a proposta com a página de
 * proposta; a assinada, o contrato e a matrícula com o acompanhamento.
 */
export function arquivoLiberado(papel: Papel, n: NegocioDoCliente | null, arquivo: ArquivoDoNegocio): boolean {
  if (papel !== 'cliente' || !propostaExiste(n) || !n.arquivos.includes(arquivo)) return false;
  return arquivo === 'proposta' ? true : acompanhamentoLiberado(n);
}

export const ARQUIVOS: ReadonlySet<string> = new Set<ArquivoDoNegocio>(['proposta', 'proposta-assinada', 'contrato', 'matricula']);

/** Endereço da rota que pede o link à Dash: /<slug>/<token>/arquivo/<tipo>. */
export const hrefDoArquivo = (base: string, arquivo: ArquivoDoNegocio) => `${base}/arquivo/${arquivo}`;

// --- Proposta -----------------------------------------------------------------

const ORDEM_DA_PROPOSTA: EstadoDaProposta[] = ['negociacao', 'proposta', 'respondidas', 'contrato', 'assinadas'];
const TITULO_DO_ESTADO: Record<EstadoDaProposta, string> = {
  negociacao: 'Negociação',
  proposta: 'Proposta enviada',
  respondidas: 'Resposta do vendedor',
  contrato: 'Contrato da proposta',
  assinadas: 'Proposta assinada',
  arquivadas: 'Proposta arquivada',
};

const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
};

/** A linha do tempo da proposta, com os estados da Dash. */
export function passosDaProposta(n: NegocioDoCliente): Passo[] {
  const atual = ORDEM_DA_PROPOSTA.indexOf(n.estado);
  return ORDEM_DA_PROPOSTA.map((estado, i) => {
    const situacao: SituacaoDoPasso = i < atual || (i === atual && estado === 'assinadas') ? 'feito' : i === atual ? 'agora' : 'falta';
    // A contraproposta é a resposta do vendedor: o valor vai na nota, e a data
    // dela é a data do passo (sem repetir a data na nota).
    const contraproposta = estado === 'respondidas' ? n.contraproposta : null;
    return {
      chave: estado,
      titulo: TITULO_DO_ESTADO[estado],
      nota: contraproposta ? `Contraproposta de ${reais(contraproposta.valor)}` : null,
      situacao,
      data: situacao === 'falta' ? null : contraproposta?.em ?? n.datas_do_estado[estado] ?? null,
      previsto: null,
      comQuem: null,
      esperaDocumentos: false,
    };
  });
}

// --- Acompanhamento ---------------------------------------------------------

/** Subetapas do Contrato no imóvel pronto, na ordem da Dash, com a linha de explicação do protótipo. */
const SUBETAPAS_DO_PRONTO: { nome: string; nota: (n: NegocioDoCliente) => string | null }[] = [
  { nome: 'Due diligence', nota: () => 'Conferência dos documentos e das certidões' },
  { nome: 'Feitura', nota: () => 'Redação do contrato' },
  { nome: 'Em análise', nota: (n) => (n.com_financiamento ? 'O banco analisa o financiamento' : null) },
  { nome: 'ITBI', nota: () => 'Imposto de transmissão' },
  { nome: 'Escritura', nota: () => null },
  { nome: 'Registro', nota: () => 'Registro na matrícula' },
];

const COM_QUEM: Record<ResponsavelPelaEtapa, string> = {
  imobiliaria: 'Agora está com a Lotus.',
  construtora: 'Agora está com a construtora.',
  banco: 'Agora está com o banco.',
  cartorio: 'Agora está com o cartório.',
  cliente: 'Agora é com você.',
};

export function comQuemEstaAEtapa(r: ResponsavelPelaEtapa | null): string | null {
  return r ? COM_QUEM[r] : null;
}

function documentosNaPagina(n: NegocioDoCliente): DocumentosNaPagina | null {
  if (!n.documentos?.length) return null;
  return { lista: n.documentos, faltam: n.documentos.filter((d) => !d.recebido).length, portal: n.portal ?? null };
}

const semAcento = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const chaveDaSubetapa = (nome: string) => `contrato:${semAcento(nome).replace(/\s+/g, '-')}`;

type Molde = { chave: string; titulo: string; nota: string | null };

function moldesDoAcompanhamento(n: NegocioDoCliente): Molde[] {
  const contrato: Molde[] =
    n.tipo === 'pronto'
      ? SUBETAPAS_DO_PRONTO.map((s) => ({ chave: chaveDaSubetapa(s.nome), titulo: `Contrato · ${s.nome}`, nota: s.nota(n) }))
      : [{ chave: 'contrato', titulo: 'Contrato', nota: 'Contrato com a construtora' }];
  return [
    { chave: 'proposta_aceita', titulo: 'Proposta aceita', nota: 'Em negociação até as assinaturas' },
    ...contrato,
    { chave: 'compra_concluida', titulo: 'Compra concluída', nota: null },
    { chave: 'pos_vendas', titulo: 'Pós-vendas · Relacionamento', nota: n.tipo === 'lancamento' ? 'Até as chaves' : null },
  ];
}

/**
 * Qual passo é o atual, pela etapa e subetapa da Dash. Devolve o índice do
 * passo atual e se ele já conta como feito (a compra concluída não tem "agora").
 */
function posicaoAtual(n: NegocioDoCliente, moldes: Molde[]): { indice: number; feito: boolean } {
  const indiceDe = (chave: string) => moldes.findIndex((m) => m.chave === chave);
  switch (n.etapa) {
    case 'contrato': {
      if (n.tipo === 'lancamento') return { indice: indiceDe('contrato'), feito: false };
      const sub = n.subetapa ? SUBETAPAS_DO_PRONTO.findIndex((s) => semAcento(s.nome) === semAcento(n.subetapa ?? '')) : -1;
      return { indice: 1 + Math.max(0, sub), feito: false };
    }
    case 'a_receber':
    case 'recebido':
      return { indice: indiceDe('compra_concluida'), feito: true };
    case 'pos_vendas':
      return { indice: indiceDe('pos_vendas'), feito: false };
    default:
      // Assinada e ainda em "Proposta aceita" (ou sem etapa): a aceitação já
      // está feita, e o atual é o primeiro passo do contrato.
      return { indice: 1, feito: false };
  }
}

/** As etapas do Jurídico como o cliente vê, da proposta aceita ao pós-venda. */
export function passosDoAcompanhamento(n: NegocioDoCliente): Passo[] {
  const moldes = moldesDoAcompanhamento(n);
  const { indice, feito } = posicaoAtual(n, moldes);
  const concluidaEm: Record<string, string | undefined> = { proposta_aceita: n.datas_do_estado.assinadas };
  for (const [subetapa, data] of Object.entries(n.subetapas_concluidas ?? {})) concluidaEm[chaveDaSubetapa(subetapa)] = data;
  const faltamDocumentos = (documentosNaPagina(n)?.faltam ?? 0) > 0;
  return moldes.map((m, i) => {
    const situacao: SituacaoDoPasso = i < indice || (i === indice && feito) ? 'feito' : i === indice ? 'agora' : 'falta';
    const atual = situacao === 'agora';
    return {
      ...m,
      situacao,
      data: situacao === 'feito' ? concluidaEm[m.chave] ?? null : null,
      previsto: atual ? n.previsto : null,
      comQuem: atual ? comQuemEstaAEtapa(n.responsavel) : null,
      esperaDocumentos: atual && n.responsavel === 'cliente' && faltamDocumentos,
    };
  });
}

// --- As páginas como o papel pode vê-las --------------------------------------

function nomeDoImovel(n: NegocioDoCliente): string {
  if (n.tipo === 'lancamento') return [n.imovel.empreendimento, n.imovel.unidade].filter(Boolean).join(', ') || 'Seu imóvel';
  return n.imovel.codigo ?? 'Seu imóvel';
}

/** Só o cliente chega aqui. Sem o arquivo, ou com a fase dele ainda fechada, fica o texto de espera. */
function arquivoNaPagina(base: string, n: NegocioDoCliente, arquivo: ArquivoDoNegocio, titulo: string, espera: string, nota: string | null = null): ArquivoNaPagina {
  return arquivoLiberado('cliente', n, arquivo) ? { arquivo, titulo, href: hrefDoArquivo(base, arquivo), nota } : { arquivo, titulo, href: null, nota: espera };
}

const comData = (texto: string, data: string | undefined) => (data ? `${texto} ${dataBr(data)}` : null);

const QUANDO_ANEXAR = 'Aparece aqui quando a Lotus anexar.';

function propostaAssinada(base: string, n: NegocioDoCliente): ArquivoNaPagina {
  const espera = acompanhamentoLiberado(n) ? QUANDO_ANEXAR : 'Aparece aqui assim que todos assinarem.';
  return arquivoNaPagina(base, n, 'proposta-assinada', 'Proposta assinada', espera, comData('Assinada por todos em', n.datas_do_estado.assinadas));
}

/** `base` é /<slug>/<token>. */
export function paginaDaProposta(papel: Papel, n: NegocioDoCliente | null, base: string): PaginaDaProposta {
  if (papel !== 'cliente' || !propostaExiste(n)) return { tipo: 'nao_existe' };
  return {
    tipo: 'proposta',
    imovel: nomeDoImovel(n),
    valorProposto: n.valor_proposto,
    entrada: n.entrada,
    financiamento: n.com_financiamento ? n.financiamento : null,
    passos: passosDaProposta(n),
    arquivos: [
      arquivoNaPagina(base, n, 'proposta', 'Proposta', 'Seu corretor vai anexar a proposta aqui.', comData('Enviada em', n.datas_do_estado.proposta)),
      propostaAssinada(base, n),
    ],
    documentos: documentosNaPagina(n),
    acompanhamentoLiberado: acompanhamentoLiberado(n),
  };
}

/** `base` é /<slug>/<token>. Antes da assinatura, só o "aguardando", sem nenhum dado. */
export function paginaDoAcompanhamento(papel: Papel, n: NegocioDoCliente | null, base: string): PaginaDoAcompanhamento {
  if (papel !== 'cliente' || !propostaExiste(n)) return { tipo: 'nao_existe' };
  if (!acompanhamentoLiberado(n)) return { tipo: 'aguardando' };
  const pronto = n.tipo === 'pronto';
  const arquivos = [
    propostaAssinada(base, n),
    arquivoNaPagina(base, n, 'contrato', pronto ? 'Contrato de compra e venda' : 'Contrato com a construtora', QUANDO_ANEXAR),
  ];
  // A matrícula registrada só existe no fim do registro do imóvel pronto: aparece quando chega.
  if (pronto && n.arquivos.includes('matricula')) arquivos.push(arquivoNaPagina(base, n, 'matricula', 'Matrícula registrada', QUANDO_ANEXAR));
  return {
    tipo: 'acompanhamento',
    imovel: nomeDoImovel(n),
    negocio: pronto ? (n.com_financiamento ? 'Imóvel pronto, com financiamento' : 'Imóvel pronto') : 'Lançamento',
    passos: passosDoAcompanhamento(n),
    arquivos,
    documentos: documentosNaPagina(n),
  };
}
