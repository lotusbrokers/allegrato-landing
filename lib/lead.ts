/**
 * Camada de serviço dos leads das landings.
 *
 * As landings (components/*.tsx) só conhecem `sendLead`. O webhook da LIA fica
 * atrás de app/api/lead/route.ts: a URL e o x-webhook-secret vivem só no
 * servidor.
 *
 * As funções puras (toE164, leadId, buildLeadPayload) moram aqui, e não dentro
 * da rota, para o teste importá-las sem arrastar `next/server` junto. Quem as
 * usa é a rota — o cliente manda os campos crus e o servidor deriva o resto,
 * porque chave de deduplicação não se aceita de entrada não confiável.
 */
import { marcadorDoCorretor } from './corretor-do-link';

export type Lead = {
  name?: string;
  phone?: string;
  email?: string;
  source: string; // "landing_allegrato", sempre "landing_" + slug da rota
  interest: string; // nome do empreendimento, "Allegrato Residencial"
  message?: string;
  /**
   * Consentimento LGPD declarado no formulário (checkbox marcado) e o instante
   * em que foi dado, em ISO 8601. Opcionais porque as landings de lançamento
   * ainda não mandam o campo — o checkbox delas é obrigatório no navegador.
   */
  consent?: boolean;
  consentAt?: string;
};

const LIMITS = {
  name: 120,
  phone: 32,
  email: 200,
  source: 64,
  interest: 200,
  message: 1000,
} as const;

/**
 * Remove caracteres de controle, trimming de espaços e corta no limite do campo.
 * Quebra de linha vira espaço em vez de sumir: num campo de mensagem ela separa
 * palavras, e sem o espaço "no sábado" + "Tenho 2 filhos" chegava grudado.
 */
function clean(raw: string | undefined, max: number): string {
  if (!raw) return '';
  return raw
    .replace(/[\t\n\r]+/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

/**
 * Telefone brasileiro para E.164.
 *
 * Fora do padrão conhecido devolvemos os dígitos crus em vez de string vazia:
 * o contrato diz que telefone inválido não derruba o evento, e um número
 * torto ainda é mais útil para um humano do que nenhum número.
 */
export function toE164(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (!d) return '';
  if (d.length === 10 || d.length === 11) return '+55' + d; // fixo ou celular com DDD
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return '+' + d;
  return d;
}

/**
 * Dígitos de um telefone com DDD, sem o código do país: é o que as máscaras das
 * landings mostram no campo. O preenchimento automático do celular costuma
 * trazer o número com +55, e cortar em 11 dígitos sem tirar o código fazia
 * "+55 11 91234-5678" virar "(55) 11912-3456".
 *
 * O 55 só sai quando sobram 10 dígitos ou mais: ele também é DDD, no Rio Grande
 * do Sul.
 */
export function digitosComDdd(raw: string): string {
  return raw.replace(/\D/g, '').replace(/^55(?=\d{10})/, '').slice(0, 11);
}

/**
 * Chave natural de deduplicação: "portal:<source>:<telefone ou nome>".
 *
 * Determinística e sem estado, então a mesma pessoa preenchendo o mesmo
 * formulário duas vezes gera o mesmo id — inclusive depois de recarregar a
 * página, o que um UUID guardado em ref não faria.
 */
export function leadId(source: string, phone: string, name: string): string {
  const digits = toE164(phone).replace(/\D/g, '');
  const key =
    digits ||
    name.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 60);
  return `portal:${source}:${key}`;
}

/**
 * Consentimento declarado no corpo é válido: marcado (`true`, não "true" nem 1)
 * e datado com um instante ISO 8601 que o Date consegue ler. Função pura para
 * a rota e o teste falarem da mesma regra.
 */
export function consentimentoValido(consent: unknown, consentAt: unknown): boolean {
  return consent === true && typeof consentAt === 'string' && !Number.isNaN(Date.parse(consentAt));
}

/** Envelope do webhook. Campos vazios são omitidos, não enviados em branco. */
export function buildLeadPayload(lead: Lead): {
  event: 'lead.created';
  data: Record<string, string>;
} {
  const name = clean(lead.name, LIMITS.name);
  const phone = toE164(clean(lead.phone, LIMITS.phone));
  const source = clean(lead.source, LIMITS.source);

  const data: Record<string, string> = {
    id: leadId(source, phone, name),
    source,
    interest: clean(lead.interest, LIMITS.interest),
  };
  if (name) data.name = name;
  if (phone) data.phone = phone;

  const email = clean(lead.email, LIMITS.email);
  if (email) data.email = email;

  // O consentimento vai dentro de `message`, em texto. O contrato do webhook é
  // um Record<string,string> fechado e um campo desconhecido poderia ser
  // recusado do outro lado; em texto ele fica legível e auditável por quem
  // atende. Se o CRM abrir campo próprio para isto, é só mover daqui.
  const consentimento =
    lead.consent === true
      ? `Consentimento LGPD: sim, em ${clean(lead.consentAt, 40) || 'data não informada'}.`
      : '';
  const message = clean([lead.message, consentimento].filter(Boolean).join(' · '), LIMITS.message);
  if (message) data.message = message;

  return { event: 'lead.created', data };
}

/**
 * Lead dos formulários das páginas do portal: imóvel, condomínio, lançamentos,
 * corretores e, desde 08/12/2026, "Salvar esta busca" e o cadastro dos
 * favoritos; desde 09/12/2026, o simulador de financiamento; desde 22/12/2026,
 * o diagnóstico de "Por que meu imóvel não vende?"; desde 23/12/2026, o cadastro
 * da Página do investidor. Até 18/10/2026 os quatro primeiros só mostravam
 * "Recebido!" e não mandavam nada; quem preenchia sumia.
 *
 * `source` é "landing_lotus-<página>": passa no SOURCE_RE da rota e não é
 * landing de lançamento (rota lotus-*), então o lead não ganha marca de
 * lançamento. O código do corretor que mandou o link vai no `message`, com o
 * mesmo marcador do WhatsApp, e o consentimento vai declarado porque o checkbox
 * de todos é obrigatório.
 */
export function leadDoPortal(
  pagina: 'imovel' | 'condominio' | 'lancamentos' | 'corretores' | 'busca' | 'favoritos' | 'simulador' | 'imovel-nao-vende' | 'investidor',
  campos: Pick<Lead, 'name' | 'phone' | 'email' | 'interest'> & { detalhes?: string[] },
  codigoDoCorretor: string | null,
  agora = new Date(),
): Lead {
  const { detalhes = [], ...resto } = campos;
  const marcador = codigoDoCorretor ? marcadorDoCorretor(codigoDoCorretor) : '';
  return {
    ...resto,
    source: `landing_lotus-${pagina}`,
    message: [...detalhes, marcador].filter(Boolean).join(' · '),
    consent: true,
    consentAt: agora.toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Cliente — usado pelas landings                                      */
/* ------------------------------------------------------------------ */

/**
 * Registra o lead. Dispara e NÃO espera, de propósito.
 *
 * Quem chama faz `window.open(WhatsApp)` logo em seguida, e um `await` aqui
 * tiraria o open da pilha do gesto do usuário — o bloqueador de pop-up mataria
 * a aba do WhatsApp. Registrar o lead nunca pode piorar a experiência de quem
 * acabou de preencher o formulário.
 *
 * `keepalive` mantém o POST vivo se a pessoa fechar a aba logo depois de enviar.
 * Falha é silenciosa para o visitante e fica logada no servidor.
 */
export function sendLead(lead: Lead): void {
  void fetch('/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
    keepalive: true,
  }).catch(() => {
    // rede caiu no meio: o visitante segue para o WhatsApp normalmente
  });
}
