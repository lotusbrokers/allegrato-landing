/** O que importa do process.env aqui; os testes passam um objeto à mão. */
type Ambiente = { NODE_ENV?: string; NEXT_PHASE?: string };

/**
 * Leitura do Supabase que falhou: lançar o erro ou seguir com o fallback?
 *
 * No servidor de produção, LANÇAR. As páginas do portal são ISR: o que a
 * regeneração produz fica guardado até a próxima, 1 h depois. Engolindo o
 * erro, a página sai sem os dados do banco e é guardada como se fosse a
 * versão boa. Foi assim que, em 21/12/2026, sete páginas de construtora
 * ficaram uma hora em 404: sem os lançamentos do banco, a construtora não
 * existia na lista e a página caía no notFound(). Lançando, a regeneração
 * falha, o Next continua servindo a última versão boa e tenta de novo pouco
 * depois (a cada 30 s, no Next 15).
 *
 * No `next build`, seguir com o fallback. É ali que a página é gerada pela
 * primeira vez, não há versão anterior para servir, e lançar derrubaria o
 * build inteiro sem banco, inclusive o de conferência, com env falso. Se o
 * Supabase cair durante o build de produção, as páginas saem com o fallback
 * e se refazem na primeira regeneração, até 1 h depois, como sempre foi.
 *
 * No `next dev` e nos testes, também seguir: não há cache para estragar, e a
 * página continua abrindo com env falso.
 *
 * Quem chama escolhe o fallback; esta função só diz se ele vale aqui.
 */
export function deveLancarFalhaDoBanco(ambiente: Ambiente = process.env): boolean {
  return ambiente.NODE_ENV === 'production' && ambiente.NEXT_PHASE !== 'phase-production-build';
}

/**
 * O `if (error)` de uma leitura do Supabase que alimenta página: lança onde
 * deveLancarFalhaDoBanco manda; nos outros casos, loga e devolve o fallback.
 *
 * `onde` abre a mensagem, no formato dos logs de sempre:
 * "[getCondominio] erro Supabase: fetch failed".
 */
export function tratarFalhaDoBanco<T>(
  onde: string,
  erro: { message: string },
  fallback: T,
  ambiente: Ambiente = process.env,
): T {
  if (deveLancarFalhaDoBanco(ambiente)) {
    throw new Error(`[${onde}] erro Supabase: ${erro.message}`, { cause: erro });
  }
  console.error(`[${onde}] erro Supabase:`, erro.message);
  return fallback;
}
