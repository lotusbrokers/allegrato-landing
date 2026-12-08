/**
 * Regras dos favoritos, as mesmas no navegador e no servidor.
 *
 * O formulário usa as mensagens para avisar no próprio campo; a API passa pelas
 * mesmas funções, porque entrada de fora não é confiável. Cada `erroDo…`
 * devolve a mensagem para a pessoa, ou '' quando o valor serve.
 */
import { diaEmJundiai } from '../blog-agenda';
import { DOMINIO_OFICIAL } from '../indexacao.mjs';

export const MAXIMO_DE_FAVORITOS = 100;
export const MINIMO_DA_SENHA = 8;

/** A Política de Privacidade diz que os serviços são para maiores de 18 anos. */
const IDADE_MINIMA = 18;

export function erroDoTelefone(telefone: string): string {
  const digitos = telefone.replace(/\D/g, '').length;
  return digitos >= 10 && digitos <= 13 ? '' : 'Informe o WhatsApp com DDD, como (11) 99999-9999.';
}

export function erroDoEmail(email: string): string {
  return email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? '' : 'Confira o e-mail.';
}

export function erroDaSenha(senha: string): string {
  return senha.length >= MINIMO_DA_SENHA && senha.length <= 200 ? '' : `Use uma senha com ${MINIMO_DA_SENHA} caracteres ou mais.`;
}

/** `nascimento` em dd/mm/aaaa. */
export function erroDoNascimento(nascimento: string, agora = new Date()): string {
  const [, dia, mes, ano] = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(nascimento) ?? [];
  const data = new Date(`${ano}-${mes}-${dia}T00:00:00Z`);
  // "31/02" existe para o Date (vira março): só vale se o dia continuar o mesmo.
  if (!ano || Number(ano) < 1900 || Number.isNaN(data.getTime()) || data.getUTCDate() !== Number(dia)) {
    return 'Use dia, mês e ano, como 05/09/1985.';
  }
  const maioridade = `${Number(ano) + IDADE_MINIMA}-${mes}-${dia}`;
  return maioridade <= diaEmJundiai(agora) ? '' : `O cadastro é para maiores de ${IDADE_MINIMA} anos.`;
}

/** Põe as barras enquanto a pessoa digita só os números: "05091985" vira "05/09/1985". */
export function comBarras(texto: string): string {
  const digitos = texto.replace(/\D/g, '').slice(0, 8);
  return [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4)].filter(Boolean).join('/');
}

/** Códigos de imóvel (AP0683) de uma fonte qualquer: sem repetir, só no formato do cadastro. */
export function lerCodigos(valor: unknown): string[] {
  if (!Array.isArray(valor)) return [];
  const codigos = valor.filter((c): c is string => typeof c === 'string' && /^[\w-]{1,24}$/.test(c));
  return [...new Set(codigos)].slice(0, MAXIMO_DE_FAVORITOS);
}

/** A lista depois de marcar ou desmarcar os códigos. */
export function comMudanca(lista: string[], codigos: string[], favorito: boolean): string[] {
  return favorito ? lerCodigos([...lista, ...codigos]) : lista.filter((c) => !codigos.includes(c));
}

/**
 * Link da lista que a pessoa decide compartilhar. Leva só os códigos dos
 * imóveis: quem abre não fica sabendo de quem é a lista, e favorito salvo depois
 * não entra num link já enviado.
 */
export function linkDaLista(codigos: string[]): string {
  return `${DOMINIO_OFICIAL}/lotus-favoritos?lista=${codigos.join(',')}`;
}
