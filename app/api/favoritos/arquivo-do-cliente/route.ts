import type { NextRequest } from 'next/server';
import { bancoDoCliente, FORMATO_DO_TOKEN } from '@/lib/cliente-banco';
import { lerPedido, lerTelefone, pedidoLiberado } from '@/lib/cliente-fases';
import { contaDaSessao, lerCorpo, pedidoInvalido, pedidosDemais, recusar, responder } from '@/lib/favoritos/api';

// O link de um arquivo da compra (proposta, minuta, contrato, matrícula) ou de
// uma certidão, para o cliente que entrou no cadastro do site e digitou o
// telefone. Quem confere o telefone é a Dash; aqui o pedido só passa adiante,
// com a chave do servidor.
//
// Fica em /api/favoritos porque a conta é a mesma dos favoritos, e o cookie da
// sessão só viaja para cá.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// A mesma recusa para telefone errado, página travada, fase fechada e link que
// não existe: a resposta não diz qual foi.
const recusado = () => recusar('Confira o telefone ou fale com o seu corretor. Depois de 5 erros seguidos, os arquivos travam por 15 minutos.', 404);

/**
 * { token, arquivo, telefone } ou { token, certidao, telefone } → { url }, um
 * endereço que vale 1 minuto: o navegador abre na hora.
 */
export async function POST(req: NextRequest) {
  if (!(await contaDaSessao(req))) return recusar('Entre no seu cadastro para abrir o arquivo.', 401);

  const corpo = (await lerCorpo(req)) ?? {};
  const { token } = corpo;
  const telefone = lerTelefone(corpo.telefone);
  const pedido = lerPedido(corpo);
  if (typeof token !== 'string' || !FORMATO_DO_TOKEN.test(token) || !pedido || !telefone) return pedidoInvalido();

  const recusa = pedidosDemais(req);
  if (recusa) return recusa;

  const banco = bancoDoCliente();
  const pagina = await banco.pagina(token);
  const negocio = pagina?.papel === 'cliente' ? await banco.negocio(token) : null;
  if (!pagina || !pedidoLiberado(pagina.papel, negocio, pedido)) return recusado();

  const link = await banco.linkDoArquivo(token, pedido, telefone);
  if ('url' in link) return responder(link);
  return link.falha === 'recusado' ? recusado() : recusar('Não deu para abrir o arquivo agora. Tente de novo em alguns minutos ou fale com o seu corretor.', 503);
}
