import type { NextRequest } from 'next/server';
import { contaDaSessao, lerCorpo, pedidoInvalido, recusar, responder, semSessao } from '@/lib/favoritos/api';
import { listasDoSite } from '@/lib/favoritos/listas';
import { lerCodigos } from '@/lib/favoritos/regras';

// As opiniões da lista de quem está conectado: as notas da própria pessoa e as
// respostas de quem ela convidou. O convidado responde por ../convite.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Na primeira vez, cria a lista e o convite que vai no link compartilhado. */
export async function GET(req: NextRequest) {
  const listas = listasDoSite();
  const conta = await contaDaSessao(req);
  return listas && conta ? responder(await listas.doDono(conta.id)) : semSessao();
}

/** Dá uma nota: { codigo: 'AP0683', resposta: { notas: { valor: 4 } } }. */
export async function POST(req: NextRequest) {
  const listas = listasDoSite();
  const conta = await contaDaSessao(req);
  if (!listas || !conta) return semSessao();

  const corpo = await lerCorpo(req);
  const [codigo] = lerCodigos([corpo?.codigo]);
  if (!codigo) return pedidoInvalido();
  const guardou = await listas.responderComoDono(conta.id, codigo, corpo?.resposta);
  return guardou ? responder({ ok: true }) : recusar('Não deu para guardar a nota.', 409);
}

/** Tira um convidado da lista, com as respostas dele: { convidado: id }. */
export async function DELETE(req: NextRequest) {
  const listas = listasDoSite();
  const conta = await contaDaSessao(req);
  if (!listas || !conta) return semSessao();

  const convidado = (await lerCorpo(req))?.convidado;
  if (typeof convidado !== 'string') return pedidoInvalido();
  await listas.tirarConvidado(conta.id, convidado);
  return responder({ ok: true });
}
