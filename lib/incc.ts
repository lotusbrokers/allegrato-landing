/**
 * INCC-M (FGV) pelo Banco Central, para a Página do investidor.
 *
 * Série 7456 do SGS, "Índice Nacional de Custo da Construção-Mercado
 * (INCC-M)", em variação % mensal: nome conferido no serviço do SGS em
 * 21/12/2026 (a série 192 é o INCC-DI). É o índice que corrige o saldo da
 * maioria dos contratos na planta. A API é pública e sem chave, e a página é
 * refeita a cada hora, então o número acompanha a FGV sem ninguém mexer.
 */
export const SERIE_DO_INCC_M = 7456;

const URL_DO_INCC_M = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${SERIE_DO_INCC_M}/dados/ultimos/12?formato=json`;

export type Incc = {
  /** Mês do último dado, "2026-11". */
  mes: string;
  /** % no último mês. */
  variacaoDoMes: number;
  /** % composto dos 12 últimos meses, com duas casas. */
  acumulado12Meses: number;
};

/**
 * Os 12 últimos pontos da série → o último mês e o acumulado em 12 meses.
 * null se vier menos de 12 pontos ou algum fora do formato
 * `{ data: "01/11/2026", valor: "0.30" }`: número errado não vai para a página.
 */
export function resumirIncc(pontos: unknown): Incc | null {
  if (!Array.isArray(pontos) || pontos.length < 12) return null;
  const lidos = pontos.slice(-12).map((p) => {
    const data = typeof p?.data === 'string' ? /^\d{2}\/(\d{2})\/(\d{4})$/.exec(p.data) : null;
    const valor = typeof p?.valor === 'string' && p.valor.trim() !== '' ? Number(p.valor) : NaN;
    return data && Number.isFinite(valor) ? { mes: `${data[2]}-${data[1]}`, valor } : null;
  });
  if (lidos.some((l) => l === null)) return null;
  const meses = lidos as { mes: string; valor: number }[];
  const fator = meses.reduce((f, m) => f * (1 + m.valor / 100), 1);
  const ultimo = meses[meses.length - 1];
  return {
    mes: ultimo.mes,
    variacaoDoMes: ultimo.valor,
    acumulado12Meses: Math.round((fator - 1) * 10000) / 100,
  };
}

/**
 * Busca o INCC-M. Banco Central fora do ar ou resposta estranha devolvem null,
 * e a página sai sem a linha do índice: falta de um número de contexto não
 * pode derrubar a página nem segurar a versão anterior.
 */
export async function buscarIncc(): Promise<Incc | null> {
  try {
    const resposta = await fetch(URL_DO_INCC_M, { signal: AbortSignal.timeout(8000) });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const incc = resumirIncc(await resposta.json());
    if (!incc) console.warn('[incc] resposta do Banco Central fora do formato esperado');
    return incc;
  } catch (e) {
    console.warn('[incc] Banco Central indisponível:', e instanceof Error ? e.message : e);
    return null;
  }
}
