/**
 * Regra do aviso ao corretor: o cliente abriu a página 3 vezes no mesmo dia
 * ("O Erick está olhando o AP0018 agora, ligue").
 *
 * - Uma abertura é um carregamento da página 10 min ou mais depois da abertura
 *   anterior: recarregar ou voltar à aba logo em seguida não conta de novo.
 * - O dia é o de São Paulo: 23h50 e 0h10 são dias diferentes.
 * - Só o cliente conta. O banco só devolve os carregamentos dele, e só com
 *   consentimento (registrar_evento, supabase/migrations/0007).
 *
 * O "uma vez por dia" não mora aqui: é a chave única de cliente_pagina_avisos
 * no banco. Aqui só a conta, que é o que a tarefa pede testada.
 */

export const INTERVALO_ENTRE_ABERTURAS_MS = 10 * 60_000;
export const ABERTURAS_PARA_AVISAR = 3;

const FORMATO_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** "2026-11-16": o dia em São Paulo. */
export function diaEmSaoPaulo(d: Date): string {
  return FORMATO_DIA.format(d);
}

/** Quantas aberturas os carregamentos somam no dia de `agora` (São Paulo). */
export function aberturasNoDia(carregamentos: readonly (Date | string)[], agora: Date): number {
  const hoje = diaEmSaoPaulo(agora);
  const doDia = carregamentos
    .map((c) => new Date(c))
    .filter((d) => !Number.isNaN(d.getTime()) && diaEmSaoPaulo(d) === hoje)
    .sort((a, b) => a.getTime() - b.getTime());
  let aberturas = 0;
  let ultima = Number.NEGATIVE_INFINITY;
  for (const d of doDia) {
    if (d.getTime() - ultima >= INTERVALO_ENTRE_ABERTURAS_MS) {
      aberturas += 1;
      ultima = d.getTime();
    }
  }
  return aberturas;
}

export function deveAvisarCorretor(carregamentos: readonly (Date | string)[], agora: Date): boolean {
  return aberturasNoDia(carregamentos, agora) >= ABERTURAS_PARA_AVISAR;
}

/**
 * A mensagem do WhatsApp ao corretor. Sem imóvel visto, sem o código. Frase
 * sem gênero: o cadastro não diz como a pessoa prefere ser tratada.
 */
export function mensagemDoAviso(primeiroNome: string, codigoImovel: string | null): string {
  const nome = primeiroNome.trim() || 'Seu lead';
  return codigoImovel
    ? `${nome} está olhando o ${codigoImovel} agora, ligue.`
    : `${nome} abriu a página 3 vezes hoje, ligue.`;
}
