import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { chaveDoConvidado, lerCorpo, pedidoInvalido, recusar, responder, responderConvidado, respostasDemais } from '@/lib/favoritos/api';
import { listasDoSite } from '@/lib/favoritos/listas';
import { ERRO_DO_NOME, lerCodigos, lerNome } from '@/lib/favoritos/regras';

// A opinião de quem abriu o link de uma lista. Não pede cadastro: a pessoa diz o
// nome e só lê e muda o que ela mesma respondeu.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Contexto = { params: Promise<{ convite: string }> };

const semConvite = () => recusar('Esta lista não está recebendo opiniões.', 404);

export async function GET(req: NextRequest, { params }: Contexto) {
  const lista = await listasDoSite()?.doConvidado((await params).convite, chaveDoConvidado(req));
  return lista ? responder(lista) : semConvite();
}

/** A pessoa se apresenta: { nome: 'Ana' }. */
export async function PUT(req: NextRequest, { params }: Contexto) {
  const recusa = respostasDemais(req);
  if (recusa) return recusa;

  const nome = lerNome((await lerCorpo(req))?.nome);
  if (!nome) return recusar(ERRO_DO_NOME, 400);
  const chave = chaveDoConvidado(req) || randomUUID();
  const entrou = await listasDoSite()?.entrar((await params).convite, chave, nome);
  return entrou ? responderConvidado(chave) : semConvite();
}

/** Opina sobre um imóvel, com a `Resposta` de lib/favoritos/regras: { codigo: 'AP0683', resposta: { gostou: true } }. */
export async function POST(req: NextRequest, { params }: Contexto) {
  const recusa = respostasDemais(req);
  if (recusa) return recusa;

  const corpo = await lerCorpo(req);
  const [codigo] = lerCodigos([corpo?.codigo]);
  if (!codigo) return pedidoInvalido();
  const guardou = await listasDoSite()?.responderComoConvidado((await params).convite, chaveDoConvidado(req), codigo, corpo?.resposta);
  return guardou ? responder({ ok: true }) : recusar('Não deu para guardar a sua resposta.', 409);
}

/** Apaga o nome e as respostas da pessoa nesta lista. */
export async function DELETE(req: NextRequest, { params }: Contexto) {
  const saiu = await listasDoSite()?.sair((await params).convite, chaveDoConvidado(req));
  return saiu ? responder({ ok: true }) : semConvite();
}
