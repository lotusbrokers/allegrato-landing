/**
 * O que as rotas de /api/favoritos têm em comum: respostas, cookie da sessão,
 * leitura do corpo e limite de tentativas.
 *
 * Toda falha sai como { erro: 'mensagem para a pessoa' }, que a janela de
 * cadastro mostra como veio.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { contasDoSite, SESSAO_EM_SEGUNDOS, type Entrada } from './contas';

const COOKIE = 'lotus_favoritos_sessao';

// Cadastro com 100 favoritos tem menos de 2 KB.
const MAXIMO_DO_CORPO = 16 * 1024;

export function responder(corpo: object, status = 200): NextResponse {
  return NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } });
}

export const recusar = (erro: string, status: number) => responder({ erro }, status);
export const semCadastro = () => recusar('O cadastro está fora do ar. Tente de novo mais tarde.', 503);
export const semSessao = () => recusar('Entre de novo para ver seus favoritos.', 401);

/**
 * Corpo JSON, ou null se vier de outro tipo, grande demais ou ilegível. Exigir
 * application/json também barra formulário de outro site: esse tipo o navegador
 * não manda para cá sem o site autorizar.
 */
export async function lerCorpo(req: NextRequest): Promise<Record<string, unknown> | null> {
  const tamanho = Number(req.headers.get('content-length'));
  const json = req.headers.get('content-type')?.startsWith('application/json');
  if (!json || !(tamanho > 0 && tamanho <= MAXIMO_DO_CORPO)) return null;
  const corpo: unknown = await req.json().catch(() => null);
  return corpo && typeof corpo === 'object' ? (corpo as Record<string, unknown>) : null;
}

/* ---------------------------------- sessão ------------------------------ */

// O script da página não lê este cookie, e ele só viaja para /api/favoritos.
const OPCOES_DO_COOKIE = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/api/favoritos',
} as const;

export function contaDaSessao(req: NextRequest) {
  return contasDoSite()?.daSessao(req.cookies.get(COOKIE)?.value) ?? null;
}

export function responderEntrada(entrada: Entrada): NextResponse {
  const resposta = responder({ codigos: entrada.favoritos, nova: entrada.nova });
  resposta.cookies.set(COOKIE, entrada.sessao, { ...OPCOES_DO_COOKIE, maxAge: SESSAO_EM_SEGUNDOS });
  return resposta;
}

export function encerrarSessao(): NextResponse {
  const resposta = responder({ ok: true });
  resposta.cookies.set(COOKIE, '', { ...OPCOES_DO_COOKIE, maxAge: 0 });
  return resposta;
}

/* --------------------------- limite de tentativas ----------------------- */

/** Conta as tentativas de cada chave na memória do processo: zera no deploy. */
export function criarLimite(maximo: number, janelaMs: number) {
  const tentativas = new Map<string, number[]>();
  return (chave: string, agora = Date.now()): boolean => {
    if (tentativas.size > 5000) tentativas.clear(); // não cresce sem fim com quem nunca volta
    const recentes = (tentativas.get(chave) ?? []).filter((t) => agora - t < janelaMs);
    const estourou = recentes.length >= maximo;
    if (!estourou) recentes.push(agora);
    tentativas.set(chave, recentes);
    return estourou;
  };
}

// Por IP, com folga: no 4G muita gente sai pelo mesmo endereço. Por e-mail,
// apertado: é o que impede testar senhas e datas de nascimento uma a uma.
const limitePorIp = criarLimite(30, 10 * 60_000);
const limitePorEmail = criarLimite(10, 60 * 60_000);

/** A recusa para quem tentou demais, ou null. Vale para cadastro e entrada. */
export function tentativasDemais(req: NextRequest, email: string): NextResponse | null {
  // O último IP é o que o proxy do servidor anexou; os outros o cliente pode forjar.
  const ip = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ?? '';
  const estourou = limitePorIp(ip) || limitePorEmail(email.trim().toLowerCase().slice(0, 200));
  return estourou ? recusar('Muitas tentativas seguidas. Espere um pouco e tente de novo.', 429) : null;
}
