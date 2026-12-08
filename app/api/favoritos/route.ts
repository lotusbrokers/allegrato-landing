import type { NextRequest } from 'next/server';
import { contaDaSessao, lerCorpo, pedidoInvalido, responder, semCadastro, semSessao } from '@/lib/favoritos/api';
import { contasDoSite } from '@/lib/favoritos/contas';
import { lerCodigos } from '@/lib/favoritos/regras';

// A lista de quem está conectado. Só o dono da sessão lê ou muda a própria
// lista; a que a pessoa compartilha vai no link e não passa por aqui.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const conta = await contaDaSessao(req);
  return conta ? responder({ codigos: conta.favoritos }) : semSessao();
}

/**
 * Marca ou desmarca: { codigos: ['AP0683'], favorito: true }. Recebe a mudança,
 * e não a lista inteira, para dois aparelhos abertos não apagarem o favorito um
 * do outro.
 */
export async function POST(req: NextRequest) {
  const contas = contasDoSite();
  if (!contas) return semCadastro();
  const conta = await contaDaSessao(req);
  if (!conta) return semSessao();

  const corpo = await lerCorpo(req);
  const codigos = lerCodigos(corpo?.codigos);
  if (codigos.length === 0 || typeof corpo?.favorito !== 'boolean') return pedidoInvalido();

  await contas.mudarFavoritos(conta.id, codigos, corpo.favorito);
  return responder({ ok: true });
}

/** Muda a ordem: { codigos: ['CA055', 'AP0683'] }. Não tira nem põe imóvel. */
export async function PUT(req: NextRequest) {
  const contas = contasDoSite();
  if (!contas) return semCadastro();
  const conta = await contaDaSessao(req);
  if (!conta) return semSessao();

  await contas.ordenarFavoritos(conta.id, lerCodigos((await lerCorpo(req))?.codigos));
  return responder({ ok: true });
}
