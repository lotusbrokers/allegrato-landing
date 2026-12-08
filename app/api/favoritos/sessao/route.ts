import type { NextRequest } from 'next/server';
import { encerrarSessao, lerCorpo, recusar, responderEntrada, semCadastro, tentativasDemais } from '@/lib/favoritos/api';
import { contasDoSite } from '@/lib/favoritos/contas';
import { lerCodigos } from '@/lib/favoritos/regras';

// Entrar e sair da conta dos favoritos.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const contas = contasDoSite();
  if (!contas) return semCadastro();

  const corpo = await lerCorpo(req);
  const { email, senha } = corpo ?? {};
  if (typeof email !== 'string' || typeof senha !== 'string') return recusar('Informe o e-mail e a senha.', 400);

  const recusa = tentativasDemais(req, email);
  if (recusa) return recusa;

  const entrada = await contas.entrar(email, senha, lerCodigos(corpo?.codigos));
  return entrada ? responderEntrada(entrada) : recusar('E-mail ou senha não conferem.', 401);
}

export async function DELETE() {
  return encerrarSessao();
}
