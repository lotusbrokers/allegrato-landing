import { join } from 'node:path';

/**
 * Pasta das contas dos favoritos, ou null quando o cadastro está desligado.
 *
 * Em produção só vale com FAVORITOS_DATA_DIR, apontando para um volume do
 * Easypanel (ver docs/favoritos.md): sem volume, as contas sumiriam a cada
 * deploy. Enquanto ela não existe, os favoritos ficam só no navegador, sem
 * cadastro. No computador, a pasta é .dados/favoritos, fora do git.
 *
 * Em .mjs porque o next.config.mjs também a usa, para dizer ao navegador se há
 * cadastro. Lida no build: ligar ou desligar pede deploy.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | null}
 */
export function pastaDasContas(env = process.env) {
  const configurada = env.FAVORITOS_DATA_DIR?.trim();
  if (configurada) return configurada;
  return env.NODE_ENV === 'development' ? join(process.cwd(), '.dados', 'favoritos') : null;
}
