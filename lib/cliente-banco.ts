/**
 * Acesso do portal aos dados da página do cliente, pelas funções do banco da
 * Dash (supabase/migrations/0007_site_do_cliente.sql). Só servidor.
 *
 * O portal não tem chave de serviço: tudo passa pelas funções, que validam o
 * token. O cliente do Supabase daqui não usa o cache do Next (dado pessoal
 * nunca fica guardado entre visitantes).
 *
 * MODO DE TESTE: com SITE_DO_CLIENTE_TESTE=1 e fora de produção, as mesmas
 * operações rodam em memória (lib/cliente-banco-teste), com uma página de
 * exemplo. É o que permite ver a página antes de a Dash aplicar a migration.
 * Em produção a variável é ignorada.
 */
import { createClient } from '@supabase/supabase-js';
import type { NegocioDoCliente, PaginaDoCliente, PedidoDeArquivo } from './cliente-tipos';
import { bancoDeTeste } from './cliente-banco-teste';

export type TipoDeEvento = 'abriu' | 'viu_imovel' | 'tempo_imovel' | 'favoritou' | 'desfavoritou' | 'votou' | 'comparou' | 'compartilhou';
export const TIPOS_DE_EVENTO: ReadonlySet<string> = new Set<TipoDeEvento>([
  'abriu', 'viu_imovel', 'tempo_imovel', 'favoritou', 'desfavoritou', 'votou', 'comparou', 'compartilhou',
]);

export type EventoDaPagina = { tipo: TipoDeEvento; codigo: string | null; duracaoMs: number | null; chave: string };
export type TipoDeAviso = 'tres_aberturas' | 'remocao_pedida';
/** O aviso que acabou de ser gravado (o do dia ainda não existia). */
export type AvisoNovo = { aviso_id: number; lead_id: string; corretor_id: string; primeiro_nome: string; codigo_imovel: string | null };

/** O endereço do arquivo, ou por que ele não abriu: a Dash recusou (telefone errado ou página travada) ou não respondeu. */
export type LinkDoArquivo = { url: string } | { falha: 'recusado' | 'fora_do_ar' };

export type BancoDoCliente = {
  pagina(token: string): Promise<PaginaDoCliente | null>;
  entrarComoConvidado(tokenConvite: string, nome: string): Promise<string | null>;
  registrarEvento(token: string, e: EventoDaPagina): Promise<{ registrado: boolean; aberturasHoje: string[] }>;
  registrarAviso(token: string, tipo: TipoDeAviso, codigo: string | null): Promise<AvisoNovo | null>;
  favoritar(token: string, codigo: string, favorito: boolean): Promise<boolean>;
  reordenarFavoritos(token: string, codigos: string[]): Promise<boolean>;
  votar(token: string, codigo: string, voto: -1 | 0 | 1): Promise<boolean>;
  consentir(token: string, aceito: boolean): Promise<boolean>;
  pedirRemocao(token: string): Promise<boolean>;
  /**
   * Fase 3: o negócio do Jurídico ligado ao lead (proposta, etapas, arquivos).
   * null sem negócio, para token que não é do cliente ou com erro.
   */
  negocio(token: string): Promise<NegocioDoCliente | null>;
  /**
   * Fase 3: link de 1 minuto para abrir um arquivo do negócio ou uma certidão,
   * gerado pela Dash na hora, depois de ela conferir o telefone do cliente. O
   * arquivo nunca passa pelo portal nem fica guardado aqui.
   */
  linkDoArquivo(token: string, pedido: PedidoDeArquivo, telefone: string): Promise<LinkDoArquivo>;
};

export { FORMATO_DO_TOKEN } from './cliente-slug';

export function modoDeTeste(): boolean {
  return process.env.SITE_DO_CLIENTE_TESTE === '1' && process.env.NODE_ENV !== 'production';
}

const semCache: typeof fetch = (input, init) => fetch(input, { ...init, cache: 'no-store' });

function clienteDoBanco() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: semCache },
  });
}

/** Chama uma função do banco; erro vira `padrao` (e log), nunca exceção na página. */
async function chamar<T>(funcao: string, args: Record<string, unknown>, padrao: T): Promise<T> {
  const { data, error } = await clienteDoBanco().rpc(funcao, args);
  if (error) {
    console.error(`[site-do-cliente] ${funcao}:`, error.message);
    return padrao;
  }
  return (data ?? padrao) as T;
}

const bancoSupabase: BancoDoCliente = {
  pagina: (token) => chamar<PaginaDoCliente | null>('pagina_do_cliente', { p_token: token }, null),
  entrarComoConvidado: (tokenConvite, nome) =>
    chamar<string | null>('entrar_como_convidado', { p_token_convite: tokenConvite, p_nome: nome }, null),
  async registrarEvento(token, e) {
    const r = await chamar<{ registrado?: boolean; aberturas_hoje?: string[] } | null>(
      'registrar_evento',
      { p_token: token, p_tipo: e.tipo, p_codigo: e.codigo, p_duracao_ms: e.duracaoMs, p_chave: e.chave },
      null,
    );
    return { registrado: Boolean(r?.registrado), aberturasHoje: r?.aberturas_hoje ?? [] };
  },
  registrarAviso: (token, tipo, codigo) =>
    chamar<AvisoNovo | null>('registrar_aviso', { p_token: token, p_tipo: tipo, p_codigo: codigo }, null),
  favoritar: (token, codigo, favorito) => chamar('favoritar', { p_token: token, p_codigo: codigo, p_favorito: favorito }, false),
  reordenarFavoritos: (token, codigos) => chamar('reordenar_favoritos', { p_token: token, p_codigos: codigos }, false),
  votar: (token, codigo, voto) => chamar('votar', { p_token: token, p_codigo: codigo, p_voto: voto }, false),
  consentir: (token, aceito) => chamar('registrar_consentimento', { p_token: token, p_aceito: aceito }, false),
  pedirRemocao: (token) => chamar('pedir_remocao', { p_token: token }, false),
  negocio: (token) => chamar<NegocioDoCliente | null>('pagina_do_cliente_juridico', { p_token: token }, null),
  linkDoArquivo: pedirLinkDoArquivo,
};

/**
 * Pede à Dash o link de um arquivo do negócio ou de uma certidão:
 * POST /api/v1/site-do-cliente/arquivo com { token, arquivo, telefone } ou
 * { token, certidao, telefone }. Servidor a servidor, com a chave da API da
 * Dash, que nunca vai ao navegador. A Dash confere o token e o telefone e
 * devolve um link assinado que vale 1 minuto.
 *
 * Telefone errado e página travada (15 minutos, depois de 5 erros seguidos) dão
 * o mesmo 404 arquivo_indisponivel. Outro 404 é endereço errado ou Dash antiga:
 * não adianta a pessoa conferir o telefone.
 */
async function pedirLinkDoArquivo(token: string, pedido: PedidoDeArquivo, telefone: string): Promise<LinkDoArquivo> {
  const foraDoAr = (motivo: unknown): LinkDoArquivo => {
    console.error(`[site-do-cliente] link de ${'arquivo' in pedido ? pedido.arquivo : `certidão ${pedido.certidao}`}:`, motivo);
    return { falha: 'fora_do_ar' };
  };
  const base = process.env.DASH_API_URL;
  const chave = process.env.DASH_API_KEY;
  if (!base || !chave) return foraDoAr('DASH_API_URL ou DASH_API_KEY ausente');
  try {
    const r = await fetch(`${base.replace(/\/$/, '')}/api/v1/site-do-cliente/arquivo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chave}` },
      body: JSON.stringify({ token, ...pedido, telefone }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const texto = await r.text();
    if (r.status === 404 && /arquivo_indisponivel/i.test(texto)) return { falha: 'recusado' };
    if (!r.ok) return foraDoAr(`HTTP ${r.status}`);
    // A API da Dash põe algumas respostas dentro de `data`.
    const dados = JSON.parse(texto) as { url?: unknown; data?: { url?: unknown } } | null;
    const url = dados?.url ?? dados?.data?.url;
    return typeof url === 'string' && url.startsWith('https://') ? { url } : foraDoAr('resposta sem o link');
  } catch (e) {
    return foraDoAr(e instanceof Error ? e.message : e);
  }
}

export function bancoDoCliente(): BancoDoCliente {
  return modoDeTeste() ? bancoDeTeste : bancoSupabase;
}
