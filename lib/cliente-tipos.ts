/**
 * Formato da página do cliente como a função `pagina_do_cliente` do banco a
 * devolve (supabase/migrations/0007_site_do_cliente.sql). Módulo só de tipos:
 * a rota, a API, o componente e os testes importam daqui.
 */

/** Quem abriu: o cliente, um convidado que já disse o nome, ou alguém no link de convite. */
export type Papel = 'cliente' | 'convidado' | 'convite';

export type ModoDaPagina = 'selecao' | 'proposta' | 'acompanhamento';

/**
 * Simulação ANEXADA pelo corretor (banco ou correspondente). O site não calcula
 * parcela, por decisão de 2026 (ver components/CtaSimulacao.tsx).
 */
export type SimulacaoAnexada = {
  banco: string;
  entrada: number;
  parcela: number;
  prazo_meses: number;
  sistema?: 'SAC' | 'Price';
  /** YYYY-MM-DD: simulação envelhece, a página mostra a data. */
  feita_em: string;
};

export type ImovelDaPagina = {
  codigo: string;
  ordem: number;
  por_que_combina: string | null;
  simulacao: SimulacaoAnexada | null;
};

export type VotoDaPagina = {
  codigo: string;
  voto: 1 | -1;
  /** null = o próprio cliente. */
  convidado_id: string | null;
  quem: string;
};

export type PaginaDoCliente = {
  papel: Papel;
  convidado: { id: string; nome: string } | null;
  slug: string;
  modo: ModoDaPagina;
  mensagem: string | null;
  primeiro_nome: string;
  consentimento_em: string | null;
  token_convite: string | null;
  corretor: { id: string; nome: string; foto: string | null } | null;
  imoveis: ImovelDaPagina[];
  favoritos: string[];
  votos: VotoDaPagina[];
};

// --- Fase 3: proposta e acompanhamento, lidos do Jurídico da Dash -----------
// Formato que `pagina_do_cliente_juridico` devolve. A função fica no banco da
// Dash, não nas migrations deste repositório. Ela só responde ao token do
// cliente: para convidado e link de convite, devolve null.

/** Estados da proposta no Jurídico da Dash, na ordem. */
export type EstadoDaProposta = 'negociacao' | 'proposta' | 'respondidas' | 'contrato' | 'assinadas' | 'arquivadas';

/** Etapas do Jurídico depois da proposta (o quadro do pós-venda), na ordem. */
export type EtapaDoJuridico = 'proposta_aceita' | 'contrato' | 'a_receber' | 'recebido' | 'pos_vendas';

/** "Responsável pela etapa" na Dash. */
export type ResponsavelPelaEtapa = 'imobiliaria' | 'construtora' | 'cliente' | 'banco' | 'cartorio';

/**
 * Arquivos que a Lotus anexa ao negócio, com os nomes da Dash, que enganam:
 * `contrato` é a minuta, que só vem depois de liberada na aba Conferir, e
 * `proposta-assinada` é o contrato assinado. O cliente só abre.
 */
export type ArquivoDoNegocio = 'proposta' | 'contrato' | 'proposta-assinada' | 'matricula';

/** Um documento que o Jurídico pede ao cliente, como na aba Documentos da Dash. */
export type DocumentoDoCliente = { nome: string; recebido: boolean };

/**
 * Uma certidão da aba Certidões do Jurídico que a Dash já pode mostrar ao
 * cliente: tem arquivo anexado. As que ainda não foram tiradas não vêm.
 */
export type CertidaoDoNegocio = {
  /** O id da certidão na Dash: é com ele que o site pede o arquivo. */
  id: string;
  /** "Certidão de Ações Trabalhistas", como na Dash. */
  nome: string;
  /** De quem é: os blocos da aba Certidões. */
  de: 'comprador' | 'imovel' | 'vendedor';
  /** O nome da pessoa ou empresa (sem CPF nem CNPJ); null nas do imóvel. */
  titular: string | null;
  /** "Tribunal Superior do Trabalho (TST)". */
  orgao: string | null;
  /** "Negativa", "Positiva", "Positiva com efeito de negativa", como na Dash. */
  resultado: string | null;
  /** YYYY-MM-DD. */
  emitida_em: string;
  /** YYYY-MM-DD; null quando a certidão não tem validade. */
  valida_ate: string | null;
};

/**
 * O que o cliente pede para abrir: um arquivo do negócio pelo nome, ou uma
 * certidão pelo id. Vai assim, sem mudar, para o endpoint da Dash.
 */
export type PedidoDeArquivo = { arquivo: ArquivoDoNegocio } | { certidao: string };

export type NegocioDoCliente = {
  tipo: 'pronto' | 'lancamento';
  com_financiamento: boolean;
  /** Imóvel de terceiro (código do portal) ou unidade do lançamento. */
  imovel: { codigo: string | null; empreendimento: string | null; unidade: string | null };
  estado: EstadoDaProposta;
  /** YYYY-MM-DD em que a proposta entrou em cada estado, do Histórico do negócio. */
  datas_do_estado: Partial<Record<EstadoDaProposta, string>>;
  valor_proposto: number | null;
  entrada: number | null;
  financiamento: { banco: string | null; valor: number | null } | null;
  /** A última resposta do vendedor com outro valor. */
  contraproposta: { valor: number; em: string } | null;
  etapa: EtapaDoJuridico | null;
  /**
   * O título do passo atual, igual ao do card do Jurídico da Dash: "Feitura",
   * "Em análise · Avaliação do banco" (pronto financiado), "Termo de
   * comissionamento" (lançamento)... Desde 09/12/2026 vem em todo estado.
   */
  subetapa: string | null;
  responsavel: ResponsavelPelaEtapa | null;
  /** YYYY-MM-DD previsto para a subetapa atual. */
  previsto: string | null;
  /**
   * Os arquivos que já existem no negócio. O endereço não vem aqui: a página
   * /<slug>/<token>/arquivo/<tipo> pede à Dash um link de vida curta na hora.
   */
  arquivos: ArquivoDoNegocio[];
  /**
   * YYYY-MM-DD em que cada passo já deixado terminou, pelo mesmo título de
   * `subetapa`. Desde 09/12/2026 a Dash manda sempre: `{}` quando nenhum passo
   * tem data, e nunca o passo atual. Sem ela, a página só fica sem as datas.
   */
  subetapas_concluidas?: Record<string, string>;

  // A Dash ainda não manda os campos abaixo. Sem eles, a página só deixa de
  // mostrar a parte de cada um.
  documentos?: DocumentoDoCliente[];
  /** O "Link do portal do cliente" do Jurídico, onde a pessoa envia e vê os documentos. */
  portal?: string;
  /** As certidões com arquivo, na ordem da aba Certidões (pedido de 21/12/2026). */
  certidoes?: CertidaoDoNegocio[];
};
