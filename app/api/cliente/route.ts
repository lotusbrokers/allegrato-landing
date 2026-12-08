import { NextResponse, type NextRequest } from 'next/server';
import { bancoDoCliente, FORMATO_DO_TOKEN, TIPOS_DE_EVENTO, type AvisoNovo, type TipoDeEvento } from '@/lib/cliente-banco';
import { deveAvisarCorretor, mensagemDoAviso } from '@/lib/cliente-aberturas';
import { EVENTOS_DO_CONVIDADO, pode, type AcaoDaPagina } from '@/lib/cliente-permissoes';

// Ações da página do cliente (/<slug>/<token>): o navegador manda, esta rota
// valida e chama as funções do banco (lib/cliente-banco). Nada aqui guarda
// estado; o banco é a fonte, e cada ação do banco revalida o token.
//
// Eventos chegam por navigator.sendBeacon: ninguém espera a resposta, e a
// página nunca trava por causa do rastreamento.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 8 * 1024;
const FORMATO_DO_CODIGO = /^[A-Za-z]{1,4}\d{1,8}$/;
const FORMATO_DA_CHAVE = /^[A-Za-z0-9_-]{8,64}$/;

// Limite por IP, em memória: é por instância e zera no deploy, como o de
// /api/lead. Uma visita normal manda algumas dezenas de eventos.
const JANELA_MS = 10 * 60_000;
const MAXIMO_NA_JANELA = 300;
const contagem = new Map<string, { inicio: number; n: number }>();

function excedeuLimite(req: NextRequest): boolean {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'sem-ip';
  const agora = Date.now();
  const atual = contagem.get(ip);
  if (!atual || agora - atual.inicio > JANELA_MS) {
    contagem.set(ip, { inicio: agora, n: 1 });
    return false;
  }
  atual.n += 1;
  return atual.n > MAXIMO_NA_JANELA;
}

const resposta = (status: number, corpo: Record<string, unknown> = {}) =>
  NextResponse.json({ ok: status < 300, ...corpo }, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Manda o aviso ao corretor pela LIA, que já fala com os corretores no WhatsApp.
 * Sem LIA_AVISO_WEBHOOK_URL (o endpoint ainda não existe do lado da LIA), o
 * aviso fica só gravado no banco, onde a Área do Corretor o mostra.
 */
async function avisarCorretor(aviso: AvisoNovo, mensagem: string): Promise<void> {
  const url = process.env.LIA_AVISO_WEBHOOK_URL;
  const segredo = process.env.LEAD_WEBHOOK_SECRET;
  if (!url || !segredo) {
    console.info('[site-do-cliente] aviso gravado; envio pela LIA desligado (LIA_AVISO_WEBHOOK_URL)');
    return;
  }
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-secret': segredo },
      body: JSON.stringify({ tipo: 'aviso_corretor', ...aviso, mensagem }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!r.ok) console.error('[site-do-cliente] LIA respondeu', r.status);
  } catch (e) {
    console.error('[site-do-cliente] aviso não entregue à LIA:', (e as Error).message);
  }
}

type Corpo = Record<string, unknown>;

export async function POST(req: NextRequest) {
  if (excedeuLimite(req)) return resposta(429);
  const texto = await req.text();
  if (texto.length > MAX_BODY_BYTES) return resposta(413);
  let corpo: Corpo;
  try {
    corpo = JSON.parse(texto) as Corpo;
  } catch {
    return resposta(400);
  }

  const { acao, token } = corpo;
  if (typeof token !== 'string' || !FORMATO_DO_TOKEN.test(token)) return resposta(400);
  const banco = bancoDoCliente();
  const pagina = await banco.pagina(token);
  if (!pagina) return resposta(404);

  // Quem abriu o link de convite diz o nome e ganha o próprio link.
  if (acao === 'entrar') {
    const nome = typeof corpo.nome === 'string' ? corpo.nome.trim() : '';
    if (pagina.papel !== 'convite' || nome.length < 1 || nome.length > 60) return resposta(400);
    const tokenDoConvidado = await banco.entrarComoConvidado(token, nome);
    return tokenDoConvidado ? resposta(200, { token: tokenDoConvidado }) : resposta(409);
  }

  if (typeof acao !== 'string' || !pode(pagina.papel, acao as AcaoDaPagina)) return resposta(403);
  const codigo = typeof corpo.codigo === 'string' && FORMATO_DO_CODIGO.test(corpo.codigo) ? corpo.codigo.toUpperCase() : null;

  switch (acao as AcaoDaPagina) {
    case 'favoritar':
      if (!codigo) return resposta(400);
      return resposta((await banco.favoritar(token, codigo, corpo.favorito === true)) ? 200 : 409);

    case 'reordenar': {
      const codigos = Array.isArray(corpo.codigos) ? corpo.codigos.filter((c): c is string => typeof c === 'string' && FORMATO_DO_CODIGO.test(c)) : [];
      if (codigos.length === 0 || codigos.length > 50) return resposta(400);
      return resposta((await banco.reordenarFavoritos(token, codigos)) ? 200 : 409);
    }

    case 'votar': {
      const voto = corpo.voto;
      if (!codigo || (voto !== 1 && voto !== -1 && voto !== 0)) return resposta(400);
      return resposta((await banco.votar(token, codigo, voto)) ? 200 : 409);
    }

    case 'consentir':
      return resposta((await banco.consentir(token, corpo.aceito === true)) ? 200 : 409);

    case 'remover': {
      // O aviso antes: depois de removida, a página não resolve mais o token.
      const aviso = await banco.registrarAviso(token, 'remocao_pedida', null);
      const ok = await banco.pedirRemocao(token);
      if (ok && aviso) await avisarCorretor(aviso, `${aviso.primeiro_nome || 'Seu lead'} pediu para remover a página de imóveis.`);
      return resposta(ok ? 200 : 409);
    }

    case 'evento': {
      const tipo = corpo.tipo;
      const chave = corpo.chave;
      if (typeof tipo !== 'string' || !TIPOS_DE_EVENTO.has(tipo) || typeof chave !== 'string' || !FORMATO_DA_CHAVE.test(chave)) return resposta(400);
      if (pagina.papel === 'convidado' && !EVENTOS_DO_CONVIDADO.has(tipo)) return resposta(403);
      const duracao = typeof corpo.duracaoMs === 'number' && corpo.duracaoMs >= 0 && corpo.duracaoMs <= 3_600_000 ? Math.round(corpo.duracaoMs) : null;
      const r = await banco.registrarEvento(token, { tipo: tipo as TipoDeEvento, codigo, duracaoMs: duracao, chave });

      // Regra das 3 aberturas (lib/cliente-aberturas). O banco grava o aviso do
      // dia uma vez só: a 4ª abertura devolve null e não manda nada.
      if (r.registrado && tipo === 'abriu' && pagina.papel === 'cliente' && deveAvisarCorretor(r.aberturasHoje, new Date())) {
        const aviso = await banco.registrarAviso(token, 'tres_aberturas', codigo);
        if (aviso) await avisarCorretor(aviso, mensagemDoAviso(aviso.primeiro_nome, aviso.codigo_imovel));
      }
      return resposta(200);
    }

    default:
      return resposta(400);
  }
}
