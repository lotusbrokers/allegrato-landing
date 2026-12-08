import { CONSENT_EVENT, readConsent } from './consent';
import { lerCodigos } from './favoritos/regras';

/**
 * Os favoritos que este navegador conhece, no localStorage.
 *
 * Com o cadastro ligado (ver docs/favoritos.md), a lista que vale é a da conta,
 * no servidor; a daqui é uma cópia, para o coração já aparecer preenchido. Sem
 * cadastro, a lista é esta.
 *
 * CONSENTIMENTO: guardar o que a pessoa pediu é armazenamento FUNCIONAL, não
 * marketing, e recusar os cookies não-essenciais não desliga os favoritos. Mesmo
 * assim, enquanto ela não respondeu o banner, a lista fica só na memória da
 * página e é gravada quando ela responde, aceitando ou recusando. Quem fez o
 * cadastro já autorizou guardar a lista e não espera o banner.
 *
 * O acesso é sempre em try/catch: navegação privada e "bloquear dados de site"
 * fazem o localStorage lançar em vez de devolver vazio.
 */

const CHAVE_FAVORITOS = 'lotus_favoritos_v1';
const CHAVE_CONTA = 'lotus_favoritos_conta';

/** O que ainda não pôde ser gravado; null quando o localStorage está em dia. */
let naMemoria: string[] | null = null;

function ler(chave: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(chave) ?? 'null');
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: unknown): boolean {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    // Cota estourada, navegação privada em Safari antigo, storage bloqueado.
    return false;
  }
}

/** A pessoa já respondeu o banner ou fez o cadastro? Só depois disso o site guarda algo. */
export function podeGuardar(): boolean {
  return readConsent() !== null || temConta();
}

export function lerFavoritos(): string[] {
  return naMemoria ?? lerCodigos(ler(CHAVE_FAVORITOS));
}

export function guardarFavoritos(codigos: string[]): void {
  if (podeGuardar() && gravar(CHAVE_FAVORITOS, codigos)) {
    naMemoria = null;
    return;
  }
  if (!naMemoria) window.addEventListener(CONSENT_EVENT, () => guardarFavoritos(lerFavoritos()), { once: true });
  naMemoria = codigos;
}

/**
 * Este navegador está conectado a uma conta dos favoritos? É só um lembrete,
 * para não perguntar ao servidor a cada visita de quem nunca se cadastrou: quem
 * decide é o cookie da sessão, que o script da página não lê.
 */
export function temConta(): boolean {
  return ler(CHAVE_CONTA) === true;
}

/** Entrou ou se cadastrou: `codigos` é a lista da conta. */
export function lembrarConta(codigos: string[]): void {
  gravar(CHAVE_CONTA, true);
  guardarFavoritos(codigos);
}

/** Saiu: a lista da conta não continua à vista de quem usar este navegador. */
export function esquecerConta(): void {
  // Nesta ordem: é ter conta que autoriza gravar a lista vazia sem o banner.
  guardarFavoritos([]);
  gravar(CHAVE_CONTA, false);
}
