import type { NextRequest } from 'next/server';
import {
  contaDaSessao,
  encerrarSessao,
  lerCorpo,
  recusar,
  responderEntrada,
  semCadastro,
  semSessao,
  tentativasDemais,
} from '@/lib/favoritos/api';
import { contasDoSite } from '@/lib/favoritos/contas';
import { listasDoSite } from '@/lib/favoritos/listas';
import { erroDaSenha, erroDoEmail, erroDoNascimento, erroDoTelefone, lerCodigos } from '@/lib/favoritos/regras';

// Cadastro dos favoritos. O nome não chega aqui: vai só no lead, do navegador
// para a Dashboard, quando a conta é nova (ver JanelaDeCadastro).

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Cria a conta ou, se o WhatsApp e o nascimento conferirem com os da conta que
 * já existe, troca a senha. "Esqueci a senha" manda o mesmo pedido sem o
 * consentimento, e então só a troca vale.
 */
export async function POST(req: NextRequest) {
  const contas = contasDoSite();
  if (!contas) return semCadastro();

  const corpo = await lerCorpo(req);
  const texto = (campo: string) => (typeof corpo?.[campo] === 'string' ? corpo[campo] : '');
  const dados = {
    email: texto('email'),
    telefone: texto('telefone'),
    nascimento: texto('nascimento'),
    senha: texto('senha'),
    consentimento: corpo?.consentimento === true,
    codigos: lerCodigos(corpo?.codigos),
  };
  const erro =
    erroDoTelefone(dados.telefone) || erroDoNascimento(dados.nascimento) || erroDoEmail(dados.email) || erroDaSenha(dados.senha);
  if (erro) return recusar(erro, 400);

  const recusa = tentativasDemais(req, dados.email);
  if (recusa) return recusa;

  const entrada = await contas.cadastrar(dados);
  if (entrada) return responderEntrada(entrada);
  return dados.consentimento
    ? recusar('Este e-mail já tem cadastro. Toque em "Já tenho cadastro" para entrar ou criar outra senha.', 409)
    : recusar('Esses dados não conferem com nenhum cadastro.', 404);
}

/** Apaga a conta de quem está conectado: senha, lista, notas e as respostas de quem a pessoa convidou. */
export async function DELETE(req: NextRequest) {
  const contas = contasDoSite();
  const conta = await contaDaSessao(req);
  if (!contas || !conta) return semSessao();
  // As respostas primeiro: se falhar no meio, a conta continua aí para tentar de novo.
  await listasDoSite()?.apagar(conta.id);
  await contas.apagar(conta.id);
  return encerrarSessao();
}
