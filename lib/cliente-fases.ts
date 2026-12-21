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
 *   Acompanhamento quando a proposta é aceita e entra em "Contrato" na Dash,
 *                  com o contrato sendo feito ("Assinadas" é o contrato
 *                  assinado). Decisão da Lotus em 09/12/2026: abrindo só na
 *                  assinatura, o cliente nunca via a due diligence nem a feitura.
 *                  Antes disso a rota responde só "ainda não liberado", sem dado
 *                  nenhum.
 *
 * Só o cliente vê as duas. Convidado e link de convite não têm essas páginas:
 * nem valor, nem arquivo, nem etapa (a função do banco também não manda nada a
 * eles; aqui é a segunda trava, como em lib/cliente-permissoes).
 *
 * Os nomes das etapas são os da Dash, com os ajustes aprovados em 16/11/2026:
 * "A receber" e "Recebido" (comissão) viram "Compra concluída", e o "Termo de
 * comissionamento" do lançamento aparece só como "Contrato". A obra do
 * lançamento fica fora. Em 09/12/2026, no pronto financiado, os 5 passos do
 * banco tomaram o lugar do "Em análise", sem o "Em análise ·" do título.
 *
 * Certidões (pedido de 21/12/2026): a página da proposta lista as que a Dash
 * manda (só as que têm arquivo), e cada uma abre como os arquivos, com o
 * cadastro e o telefone.
 */
import type {
  ArquivoDoNegocio,
  CertidaoDoNegocio,
  DocumentoDoCliente,
  EstadoDaProposta,
  NegocioDoCliente,
  Papel,
  PedidoDeArquivo,
  ResponsavelPelaEtapa,
} from './cliente-tipos';
import { diaEmSaoPaulo } from './cliente-aberturas';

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

/** Uma certidão como a página mostra: sempre com link, porque só chega a que tem arquivo. */
export type CertidaoNaPagina = {
  id: string;
  titulo: string;
  /** Órgão e, quando há, de quem é: "TST · JOAO DA SILVA". */
  origem: string | null;
  /** "Negativa · emitida em 19/12/2026". */
  resumo: string;
  /** "Vale até 17/01/2027" ou "Venceu em 30/11/2026"; null sem validade. */
  validade: string | null;
  vencida: boolean;
  href: string;
};

export type GrupoDeCertidoes = { titulo: string; certidoes: CertidaoNaPagina[] };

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
      /** Vazio enquanto a Dash não mandar certidão nenhuma: a seção não aparece. */
      certidoes: GrupoDeCertidoes[];
      /** A proposta foi aceita: a página mostra o aviso e o botão para o acompanhamento. */
      acompanhamentoLiberado: boolean;
      /** Todos assinaram o contrato. */
      contratoAssinado: boolean;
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
  return propostaExiste(n) && (n.estado === 'contrato' || n.estado === 'assinadas');
}

export function contratoAssinado(n: NegocioDoCliente | null): boolean {
  return propostaExiste(n) && n.estado === 'assinadas';
}

/**
 * O arquivo pode ser aberto por este papel agora? Só o cliente, só arquivo que
 * existe no negócio, e cada um na sua hora: a proposta e a minuta desde já; o
 * contrato assinado e a matrícula, depois que todos assinam. `arquivo` pode
 * vir do endereço.
 */
export function arquivoLiberado(papel: Papel, n: NegocioDoCliente | null, arquivo: string): arquivo is ArquivoDoNegocio {
  if (papel !== 'cliente' || !propostaExiste(n) || !n.arquivos.some((a) => a === arquivo)) return false;
  return arquivo === 'proposta' || arquivo === 'contrato' || contratoAssinado(n);
}

/** O nome do arquivo para o cliente. Não é o nome da Dash: ver ArquivoDoNegocio. */
export const TITULO_DO_ARQUIVO: Record<ArquivoDoNegocio, string> = {
  proposta: 'Proposta',
  contrato: 'Minuta do contrato',
  'proposta-assinada': 'Contrato assinado',
  matricula: 'Matrícula do imóvel',
};

/** Página que abre o arquivo, depois do cadastro e do telefone: /<slug>/<token>/arquivo/<tipo>. */
export const hrefDoArquivo = (base: string, arquivo: ArquivoDoNegocio) => `${base}/arquivo/${arquivo}`;

/**
 * A certidão pode ser aberta por este papel agora? Só o cliente, e só uma que a
 * Dash mandou no negócio: a Dash só manda certidão com arquivo, então não há
 * hora a esperar. `id` vem do endereço.
 */
export function certidaoLiberada(papel: Papel, n: NegocioDoCliente | null, id: string): boolean {
  return papel === 'cliente' && propostaExiste(n) && (n.certidoes ?? []).some((c) => c.id === id);
}

export function acharCertidao(n: NegocioDoCliente, id: string): CertidaoDoNegocio | null {
  return n.certidoes?.find((c) => c.id === id) ?? null;
}

/** Página que abre a certidão, depois do cadastro e do telefone: /<slug>/<token>/certidao/<id>. */
export const hrefDaCertidao = (base: string, id: string) => `${base}/certidao/${id}`;

/** Um pedido como chega do navegador, antes de saber se é do negócio. */
export type PedidoRecebido = { arquivo: string } | { certidao: string };

/** O arquivo ou a certidão pedidos podem ser abertos por este papel agora? */
export function pedidoLiberado(papel: Papel, n: NegocioDoCliente | null, pedido: PedidoRecebido): pedido is PedidoDeArquivo {
  return 'arquivo' in pedido ? arquivoLiberado(papel, n, pedido.arquivo) : certidaoLiberada(papel, n, pedido.certidao);
}

/** Um arquivo ou uma certidão, nunca os dois; null quando não é nenhum. Se é do negócio, quem diz é pedidoLiberado. */
export function lerPedido(corpo: { arquivo?: unknown; certidao?: unknown }): PedidoRecebido | null {
  const { arquivo, certidao } = corpo;
  if (typeof arquivo === 'string' && certidao === undefined) return { arquivo };
  if (typeof certidao === 'string' && arquivo === undefined) return { certidao };
  return null;
}

/**
 * O telefone que a pessoa digita para abrir um arquivo, ou '' se não serve. A
 * Dash aceita de 8 a 30 caracteres, com ou sem máscara. Com menos de 8 números
 * não é telefone, e mandar gastaria uma das 5 tentativas.
 */
export function lerTelefone(valor: unknown): string {
  const telefone = typeof valor === 'string' ? valor.trim() : '';
  return telefone.length <= 30 && telefone.replace(/\D/g, '').length >= 8 ? telefone : '';
}

// --- Proposta -----------------------------------------------------------------

const ORDEM_DA_PROPOSTA: EstadoDaProposta[] = ['negociacao', 'proposta', 'respondidas', 'contrato', 'assinadas'];
const TITULO_DO_ESTADO: Record<EstadoDaProposta, string> = {
  negociacao: 'Negociação',
  proposta: 'Proposta enviada',
  respondidas: 'Resposta do vendedor',
  contrato: 'Contrato da proposta',
  assinadas: 'Contrato assinado',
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

/**
 * Um passo do Contrato no imóvel pronto. `nome` é o título que a Dash manda
 * (a chave da comparação); `mostra`, o texto do site, quando é outro.
 */
type SubetapaDoPronto = { nome: string; mostra?: string; nota: string | null };

/** No financiado, a Dash troca o "Em análise" por estes 5 passos do banco, na ordem do card do Jurídico. */
const PASSOS_DO_BANCO: SubetapaDoPronto[] = [
  { nome: 'Em análise · Aprovação de crédito', mostra: 'Aprovação de crédito', nota: 'O banco analisa o seu crédito' },
  { nome: 'Em análise · Avaliação do banco', mostra: 'Avaliação do banco', nota: 'O banco avalia o imóvel' },
  { nome: 'Em análise · Conformidade', mostra: 'Conformidade', nota: 'O banco confere os documentos antes do contrato' },
  // "no banco": a assinatura do contrato de compra é a Feitura.
  { nome: 'Em análise · Assinatura', mostra: 'Assinatura no banco', nota: 'Assinatura do contrato de financiamento' },
  { nome: 'Em análise · Liberação do recurso', mostra: 'Liberação do recurso', nota: 'O banco libera o valor financiado' },
];

/** Subetapas do Contrato no imóvel pronto, na ordem da Dash, com a linha de explicação do protótipo. */
function subetapasDoPronto(financiado: boolean): SubetapaDoPronto[] {
  return [
    { nome: 'Due diligence', nota: 'Conferência dos documentos e das certidões' },
    { nome: 'Feitura', nota: 'Redação e assinatura do contrato' },
    ...(financiado ? PASSOS_DO_BANCO : [{ nome: 'Em análise', nota: null }]),
    { nome: 'ITBI', nota: 'Imposto de transmissão' },
    { nome: 'Escritura', nota: null },
    { nome: 'Registro', nota: 'Registro na matrícula' },
  ];
}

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

const TERMO = chaveDaSubetapa('Termo de comissionamento');

/** O passo que recebe a data de um título da Dash. O Termo de comissionamento é o passo "Contrato" do lançamento. */
function chaveDaData(titulo: string): string {
  const chave = chaveDaSubetapa(titulo);
  return chave === TERMO ? 'contrato' : chave;
}

type Molde = { chave: string; titulo: string; nota: string | null };

function moldesDoAcompanhamento(n: NegocioDoCliente): Molde[] {
  const contrato: Molde[] =
    n.tipo === 'pronto'
      ? subetapasDoPronto(n.com_financiamento).map((s) => ({ chave: chaveDaSubetapa(s.nome), titulo: `Contrato · ${s.mostra ?? s.nome}`, nota: s.nota }))
      : [{ chave: 'contrato', titulo: 'Contrato', nota: 'Contrato com a construtora' }];
  return [
    { chave: 'proposta_aceita', titulo: 'Proposta aceita', nota: null },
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
      const subetapa = indiceDe(chaveDaSubetapa(n.subetapa ?? ''));
      if (subetapa >= 0) return { indice: subetapa, feito: false };
      // Título sem passo no site. A Dash manda sempre um título do card do
      // Jurídico, então isto é só a rede, e nunca deixa todos os passos como
      // "falta". Antes da assinatura, é o começo do contrato. Depois, a Feitura
      // acabou e o atual é o passo seguinte: "Em análise" à vista, a aprovação de
      // crédito no financiado.
      if (!contratoAssinado(n)) return { indice: indiceDe(chaveDaSubetapa('Due diligence')), feito: false };
      return { indice: indiceDe(chaveDaSubetapa('Feitura')) + 1, feito: false };
    }
    case 'a_receber':
    case 'recebido':
      return { indice: indiceDe('compra_concluida'), feito: true };
    case 'pos_vendas':
      return { indice: indiceDe('pos_vendas'), feito: false };
    default:
      // Ainda em "Proposta aceita" no Jurídico (ou sem etapa): a aceitação já
      // está feita, e o atual é o primeiro passo do contrato.
      return { indice: 1, feito: false };
  }
}

/** As etapas do Jurídico como o cliente vê, da proposta aceita ao pós-venda. */
export function passosDoAcompanhamento(n: NegocioDoCliente): Passo[] {
  const moldes = moldesDoAcompanhamento(n);
  const { indice, feito } = posicaoAtual(n, moldes);
  // O histórico da proposta já dá duas datas: a aceitação é a entrada em
  // "Contrato", e a feitura termina quando todos assinam. As outras, só se a Dash
  // mandar. Título da Dash sem passo no site (Em negociação, Aguardando...,
  // Titularidades, Comissão recebida) não acha chave e fica de fora.
  const concluidaEm: Record<string, string | undefined> = {
    proposta_aceita: n.datas_do_estado.contrato,
    [chaveDaSubetapa('Feitura')]: n.datas_do_estado.assinadas,
  };
  for (const [titulo, data] of Object.entries(n.subetapas_concluidas ?? {})) concluidaEm[chaveDaData(titulo)] = data;
  // A compra conclui no último passo do contrato: o Registro no pronto, o Termo no lançamento.
  concluidaEm.compra_concluida = concluidaEm[n.tipo === 'pronto' ? chaveDaSubetapa('Registro') : 'contrato'];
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

/** Só o cliente chega aqui. Sem o arquivo, ou antes da hora dele, fica o texto de espera. */
function arquivoNaPagina(base: string, n: NegocioDoCliente, arquivo: ArquivoDoNegocio, espera: string, nota: string | null = null): ArquivoNaPagina {
  const aberto = arquivoLiberado('cliente', n, arquivo);
  return { arquivo, titulo: TITULO_DO_ARQUIVO[arquivo], href: aberto ? hrefDoArquivo(base, arquivo) : null, nota: aberto ? nota : espera };
}

const comData = (texto: string, data: string | undefined) => (data ? `${texto} ${dataBr(data)}` : null);

const QUANDO_ANEXAR = 'Aparece aqui quando a Lotus anexar.';

function arquivoDoContratoAssinado(base: string, n: NegocioDoCliente): ArquivoNaPagina {
  const espera = contratoAssinado(n) ? QUANDO_ANEXAR : 'Aparece aqui assim que todos assinarem.';
  return arquivoNaPagina(base, n, 'proposta-assinada', espera, comData('Assinado por todos em', n.datas_do_estado.assinadas));
}

/** Minuta e matrícula: nem toda compra tem, então só entram na lista quando dá para abrir. */
function arquivoSeHouver(base: string, n: NegocioDoCliente, arquivo: ArquivoDoNegocio): ArquivoNaPagina[] {
  return arquivoLiberado('cliente', n, arquivo) ? [{ arquivo, titulo: TITULO_DO_ARQUIVO[arquivo], href: hrefDoArquivo(base, arquivo), nota: null }] : [];
}

const GRUPOS_DE_CERTIDOES: [CertidaoDoNegocio['de'], string][] = [
  ['comprador', 'Dos compradores'],
  ['imovel', 'Do imóvel'],
  ['vendedor', 'Dos vendedores'],
];

function certidaoNaPagina(base: string, c: CertidaoDoNegocio, hoje: string): CertidaoNaPagina {
  // A certidão vale até o fim do dia da validade.
  const vencida = c.valida_ate !== null && c.valida_ate.slice(0, 10) < hoje;
  return {
    id: c.id,
    titulo: c.nome,
    origem: [c.orgao, c.titular].filter(Boolean).join(' · ') || null,
    resumo: [c.resultado, `emitida em ${dataBr(c.emitida_em)}`].filter(Boolean).join(' · '),
    validade: c.valida_ate && `${vencida ? 'Venceu em' : 'Vale até'} ${dataBr(c.valida_ate)}`,
    vencida,
    href: hrefDaCertidao(base, c.id),
  };
}

/** As certidões que a Dash mandou, nos blocos da aba Certidões; bloco sem certidão não aparece. */
export function certidoesNaPagina(n: NegocioDoCliente, base: string, hoje: string): GrupoDeCertidoes[] {
  const certidoes = n.certidoes ?? [];
  return GRUPOS_DE_CERTIDOES.map(([de, titulo]) => ({
    titulo,
    certidoes: certidoes.filter((c) => c.de === de).map((c) => certidaoNaPagina(base, c, hoje)),
  })).filter((g) => g.certidoes.length > 0);
}

/** `base` é /<slug>/<token>. `hoje` (YYYY-MM-DD) decide se uma certidão venceu. */
export function paginaDaProposta(papel: Papel, n: NegocioDoCliente | null, base: string, hoje = diaEmSaoPaulo(new Date())): PaginaDaProposta {
  if (papel !== 'cliente' || !propostaExiste(n)) return { tipo: 'nao_existe' };
  const arquivos = [
    arquivoNaPagina(base, n, 'proposta', 'Seu corretor vai anexar a proposta aqui.', comData('Enviada em', n.datas_do_estado.proposta)),
    ...arquivoSeHouver(base, n, 'contrato'),
    arquivoDoContratoAssinado(base, n),
  ];
  return {
    tipo: 'proposta',
    imovel: nomeDoImovel(n),
    valorProposto: n.valor_proposto,
    entrada: n.entrada,
    financiamento: n.com_financiamento ? n.financiamento : null,
    passos: passosDaProposta(n),
    arquivos,
    documentos: documentosNaPagina(n),
    certidoes: certidoesNaPagina(n, base, hoje),
    acompanhamentoLiberado: acompanhamentoLiberado(n),
    contratoAssinado: contratoAssinado(n),
  };
}

/** `base` é /<slug>/<token>. Antes da proposta aceita, só o "aguardando", sem nenhum dado. */
export function paginaDoAcompanhamento(papel: Papel, n: NegocioDoCliente | null, base: string): PaginaDoAcompanhamento {
  if (papel !== 'cliente' || !propostaExiste(n)) return { tipo: 'nao_existe' };
  if (!acompanhamentoLiberado(n)) return { tipo: 'aguardando' };
  const pronto = n.tipo === 'pronto';
  const arquivos = [
    // A minuta é para ler antes de assinar. Depois, fica só na página da proposta.
    ...(contratoAssinado(n) ? [] : arquivoSeHouver(base, n, 'contrato')),
    arquivoDoContratoAssinado(base, n),
    // A matrícula é só do imóvel pronto.
    ...(pronto ? arquivoSeHouver(base, n, 'matricula') : []),
  ];
  return {
    tipo: 'acompanhamento',
    imovel: nomeDoImovel(n),
    negocio: pronto ? (n.com_financiamento ? 'Imóvel pronto, com financiamento' : 'Imóvel pronto') : 'Lançamento',
    passos: passosDoAcompanhamento(n),
    arquivos,
    documentos: documentosNaPagina(n),
  };
}

/**
 * Para onde o "Voltar" de um arquivo leva: o acompanhamento, se o arquivo está
 * nele; senão, a proposta. A minuta, por exemplo, sai do acompanhamento depois
 * da assinatura e fica só na proposta.
 */
export function paginaDeVoltaDoArquivo(n: NegocioDoCliente, arquivo: ArquivoDoNegocio, base: string): 'proposta' | 'acompanhamento' {
  const acompanhamento = paginaDoAcompanhamento('cliente', n, base);
  const listado = acompanhamento.tipo === 'acompanhamento' && acompanhamento.arquivos.some((a) => a.arquivo === arquivo && a.href !== null);
  return listado ? 'acompanhamento' : 'proposta';
}
