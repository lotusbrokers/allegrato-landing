/**
 * Negócios de exemplo do Site do Cliente, para a prévia (/lotus-previa-do-cliente) e
 * para o modo de teste (lib/cliente-banco-teste). Imóvel, valores e datas são
 * inventados: a prévia pode ir ao ar, e proposta de imóvel real não se publica.
 */
import type { CertidaoDoNegocio, DocumentoDoCliente, NegocioDoCliente } from './cliente-tipos';

/** As certidões do comprador que a Lotus tira para a due diligence, como na aba Certidões. */
const CERTIDOES: CertidaoDoNegocio[] = [
  ['justica-federal', 'Certidão da Justiça Federal', 'Justiça Federal (TRF3)'],
  ['executivos-fiscais', 'Certidão de Executivos Fiscais', 'Tribunal de Justiça de São Paulo (TJSP)'],
  ['cnd-federal', 'CND de Débitos Federais', 'Receita Federal e PGFN'],
  ['trabalhista', 'Certidão de Ações Trabalhistas', 'Tribunal Superior do Trabalho (TST)'],
  ['protesto', 'Certidão de Protesto', 'CENPROT'],
].map(([id, nome, orgao]) => ({
  id,
  nome,
  de: 'comprador',
  titular: 'Marina Exemplo',
  orgao,
  resultado: 'Negativa',
  emitida_em: '2026-11-20',
  valida_ate: id === 'protesto' ? '2026-11-30' : '2026-12-30',
}));

const DOCUMENTOS = ['RG ou CNH', 'CPF', 'Comprovante de residência', 'Holerite', 'Declaração de imposto de renda', 'Extrato do FGTS', 'Certidão'];

const documentosSem = (...faltam: string[]): DocumentoDoCliente[] => DOCUMENTOS.map((nome) => ({ nome, recebido: !faltam.includes(nome) }));

/** Com contraproposta do vendedor, esperando resposta. */
const negociando: NegocioDoCliente = {
  tipo: 'pronto',
  com_financiamento: true,
  imovel: { codigo: 'AP0000', empreendimento: null, unidade: null },
  estado: 'respondidas',
  datas_do_estado: { negociacao: '2026-12-01', proposta: '2026-12-03', respondidas: '2026-12-07' },
  valor_proposto: 1900000,
  entrada: 400000,
  financiamento: { banco: 'Banco de exemplo', valor: 1500000 },
  contraproposta: { valor: 1950000, em: '2026-12-07' },
  etapa: null,
  subetapa: null,
  responsavel: null,
  previsto: null,
  arquivos: ['proposta'],
  documentos: documentosSem('Holerite', 'Declaração de imposto de renda', 'Extrato do FGTS', 'Certidão'),
};

/** Proposta aceita: a Lotus escreve o contrato, e a minuta já dá para ler. */
const contrato: NegocioDoCliente = {
  ...negociando,
  estado: 'contrato',
  datas_do_estado: { negociacao: '2026-11-10', proposta: '2026-11-12', respondidas: '2026-11-14', contrato: '2026-11-16' },
  valor_proposto: 1950000,
  entrada: 450000,
  contraproposta: { valor: 1950000, em: '2026-11-14' },
  etapa: 'contrato',
  subetapa: 'Feitura',
  responsavel: 'imobiliaria',
  previsto: '2026-12-18',
  arquivos: ['proposta', 'contrato'],
  documentos: documentosSem(),
  subetapas_concluidas: { 'Due diligence': '2026-11-25' },
  certidoes: [
    ...CERTIDOES,
    { id: 'onus-reais', nome: 'Certidão de Ônus Reais', de: 'imovel', titular: null, orgao: 'Cartório de Registro de Imóveis', resultado: null, emitida_em: '2026-11-21', valida_ate: '2026-12-21' },
  ],
};

/** Imóvel de terceiro com o contrato assinado, o crédito aprovado e o banco avaliando o imóvel. */
const pronto: NegocioDoCliente = {
  ...contrato,
  estado: 'assinadas',
  datas_do_estado: { ...contrato.datas_do_estado, assinadas: '2026-12-04' },
  subetapa: 'Em análise · Avaliação do banco',
  responsavel: 'banco',
  arquivos: ['proposta', 'contrato', 'proposta-assinada'],
  subetapas_concluidas: { 'Due diligence': '2026-11-25', Feitura: '2026-12-04', 'Em análise · Aprovação de crédito': '2026-12-08' },
};

/** Lançamento com a proposta aceita, esperando um documento do cliente para o contrato com a construtora. */
const lancamento: NegocioDoCliente = {
  ...contrato,
  tipo: 'lancamento',
  com_financiamento: false,
  imovel: { codigo: null, empreendimento: 'Residencial Modelo', unidade: 'Torre A, unidade 38' },
  datas_do_estado: { negociacao: '2026-11-20', proposta: '2026-11-21', respondidas: '2026-11-24', contrato: '2026-11-26' },
  valor_proposto: 620000,
  entrada: 62000,
  financiamento: null,
  contraproposta: null,
  subetapa: 'Termo de comissionamento',
  responsavel: 'cliente',
  previsto: '2026-12-15',
  arquivos: ['proposta'],
  documentos: documentosSem('Holerite'),
  subetapas_concluidas: undefined,
};

export const EXEMPLOS = { negociando, contrato, pronto, lancamento };
export type Exemplo = keyof typeof EXEMPLOS;
