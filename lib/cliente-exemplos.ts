/**
 * Negócios de exemplo do Site do Cliente, para a prévia (/lotus-previa-do-cliente) e
 * para o modo de teste (lib/cliente-banco-teste). Imóvel, valores e datas são
 * inventados: a prévia pode ir ao ar, e proposta de imóvel real não se publica.
 */
import type { DocumentoDoCliente, NegocioDoCliente } from './cliente-tipos';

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

/** Imóvel de terceiro com a proposta assinada e o contrato sendo escrito. */
const pronto: NegocioDoCliente = {
  ...negociando,
  estado: 'assinadas',
  datas_do_estado: { negociacao: '2026-11-10', proposta: '2026-11-12', respondidas: '2026-11-14', contrato: '2026-11-16', assinadas: '2026-11-18' },
  valor_proposto: 1950000,
  entrada: 450000,
  contraproposta: { valor: 1950000, em: '2026-11-14' },
  etapa: 'contrato',
  subetapa: 'Feitura',
  responsavel: 'imobiliaria',
  previsto: '2026-12-18',
  arquivos: ['proposta', 'proposta-assinada'],
  documentos: documentosSem(),
  subetapas_concluidas: { 'Due diligence': '2026-12-04' },
};

/** Lançamento assinado, esperando um documento do cliente para o contrato da construtora. */
const lancamento: NegocioDoCliente = {
  ...pronto,
  tipo: 'lancamento',
  com_financiamento: false,
  imovel: { codigo: null, empreendimento: 'Residencial Modelo', unidade: 'Torre A, unidade 38' },
  datas_do_estado: { negociacao: '2026-11-20', proposta: '2026-11-21', respondidas: '2026-11-24', contrato: '2026-11-26', assinadas: '2026-11-28' },
  valor_proposto: 620000,
  entrada: 62000,
  financiamento: null,
  contraproposta: null,
  subetapa: 'Termo de comissionamento',
  responsavel: 'cliente',
  previsto: '2026-12-15',
  documentos: documentosSem('Holerite'),
  subetapas_concluidas: undefined,
};

export const EXEMPLOS = { negociando, pronto, lancamento };
export type Exemplo = keyof typeof EXEMPLOS;
