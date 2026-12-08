/**
 * A simulação de financiamento que o corretor anexa a um imóvel da página do
 * cliente (/area-do-corretor/clientes/<id>). O site não calcula parcela: guarda
 * e mostra o que o banco ou o correspondente passou.
 */
import type { SimulacaoAnexada } from './cliente-tipos';

/** O valor guardado, como o corretor escreve: 14200.5 vira "14.200,50". */
export function escreverNumero(n: number | undefined): string {
  return n === undefined ? '' : n.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
}

/**
 * Número digitado no formulário, ou null. O corretor escreve "14.200,50" ou
 * "R$ 14.200,50"; colado de um sistema, pode vir "14200.5". Ponto seguido de uma
 * ou duas casas no fim é decimal: lido como milhar, viraria 142.005.
 */
export function lerNumero(digitado: string): number | null {
  const texto = digitado.replace(/[^\d.,]/g, '');
  const n = Number(/^\d+\.\d{1,2}$/.test(texto) ? texto : texto.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** null com tudo em branco; 'incompleta' se faltar banco, entrada, parcela, prazo ou data. */
export function lerSimulacao(formulario: FormData): SimulacaoAnexada | null | 'incompleta' {
  const campo = (nome: string) => String(formulario.get(nome) ?? '').trim();
  if (['banco', 'entrada', 'parcela', 'prazo_meses', 'sistema', 'feita_em'].every((nome) => !campo(nome))) return null;

  const banco = campo('banco').slice(0, 60);
  const entrada = lerNumero(campo('entrada'));
  const parcela = lerNumero(campo('parcela'));
  const prazo = lerNumero(campo('prazo_meses'));
  const feitaEm = campo('feita_em');
  if (!banco || entrada === null || parcela === null || prazo === null || !/^\d{4}-\d{2}-\d{2}$/.test(feitaEm)) return 'incompleta';

  const sistema = campo('sistema');
  return {
    banco,
    entrada,
    parcela,
    prazo_meses: Math.round(prazo),
    feita_em: feitaEm,
    ...(sistema === 'SAC' || sistema === 'Price' ? { sistema } : {}),
  };
}
