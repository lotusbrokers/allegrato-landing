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

const LEITURAS = 2;
/** Vale para as leituras juntas: Banco Central lento não dobra a espera. */
const PRAZO_MS = 8000;

/** Uma leitura da série. Lança se o Banco Central não mandar os números. */
async function lerIncc(prazo: AbortSignal): Promise<Incc> {
  const resposta = await fetch(URL_DO_INCC_M, { signal: prazo });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  const incc = resumirIncc(await resposta.json());
  if (!incc) throw new Error('resposta fora do formato esperado');
  return incc;
}

/**
 * Busca o INCC-M, com uma segunda leitura se a primeira falhar: de vez em
 * quando o Banco Central responde 304, sem os números, e acerta em seguida
 * (visto em 23/12/2026). A pausa entre as duas é necessária: o Next junta
 * pedidos iguais em andamento e devolveria a mesma falha.
 *
 * Se as duas falharem devolve null, e a página sai sem a linha do índice:
 * falta de um número de contexto não pode derrubar a página nem segurar a
 * versão anterior.
 */
export async function buscarIncc(pausaMs = 1000): Promise<Incc | null> {
  const prazo = AbortSignal.timeout(PRAZO_MS);
  for (let leitura = 1; leitura <= LEITURAS && !prazo.aborted; leitura++) {
    if (leitura > 1) await new Promise((resolve) => setTimeout(resolve, pausaMs));
    try {
      return await lerIncc(prazo);
    } catch (e) {
      const motivo = e instanceof Error ? e.message : e;
      console.warn(`[incc] Banco Central indisponível (leitura ${leitura} de ${LEITURAS}):`, motivo);
    }
  }
  return null;
}
