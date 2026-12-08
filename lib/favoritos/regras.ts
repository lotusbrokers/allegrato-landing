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
  const codigos = valor.filter((c): c is string => typeof c === 'string' && /^[A-Za-z0-9][\w-]{0,23}$/.test(c));
  return [...new Set(codigos)].slice(0, MAXIMO_DE_FAVORITOS);
}

/** A lista depois de marcar ou desmarcar os códigos. */
export function comMudanca(lista: string[], codigos: string[], favorito: boolean): string[] {
  return favorito ? lerCodigos([...lista, ...codigos]) : lista.filter((c) => !codigos.includes(c));
}

/** A lista na ordem dada. O que não veio na ordem nova (favoritado em outro aparelho) fica no fim. */
export function comOrdem(lista: string[], ordem: string[]): string[] {
  const conhecidos = ordem.filter((c) => lista.includes(c));
  return [...conhecidos, ...lista.filter((c) => !conhecidos.includes(c))];
}

/**
 * Link da lista que a pessoa decide compartilhar. Leva os códigos dos imóveis:
 * quem abre não fica sabendo de quem é a lista, e favorito salvo depois não
 * entra num link já enviado. Com o `convite`, que só quem tem conta tem, as
 * respostas de quem abrir aparecem para o dono da lista.
 */
export function linkDaLista(codigos: string[], convite?: string): string {
  return `${DOMINIO_OFICIAL}/lotus-favoritos?lista=${codigos.join(',')}${convite ? `&convite=${convite}` : ''}`;
}

/** O convite que veio de fora, ou '' se não tiver o formato: ele vira nome de arquivo e endereço de API. */
export function lerConvite(valor: unknown): string {
  return typeof valor === 'string' && /^[0-9a-f]{24}$/.test(valor) ? valor : '';
}

/* -------------------------------- opiniões ------------------------------ */

/** Os tópicos das notas, na ordem da tela. São os do protótipo do Site do Cliente. */
export const TOPICOS = [
  ['valor', 'Valor'],
  ['localizacao', 'Localização'],
  ['planta', 'Planta'],
  ['condominio', 'Condomínio / bairro'],
  ['oportunidade', 'Oportunidade'],
] as const;

export const ESCALA = [0, 1, 2, 3, 4, 5];

export type Topico = (typeof TOPICOS)[number][0];

/** O que uma pessoa achou de um imóvel. O dono da lista só dá notas: para ele, gostar é o coração. */
export type Opiniao = { gostou?: boolean; notas?: Partial<Record<Topico, number>>; comentario?: string };

/** Um toque de quem opina: só o que mudou. null apaga, como em { notas: { valor: null } }. */
export type Resposta = { gostou?: boolean | null; notas?: Partial<Record<Topico, number | null>>; comentario?: string };

/** As opiniões de uma pessoa, pelo código do imóvel. */
export type Opinioes = Record<string, Opiniao>;

/** Alguém que abriu o link da lista e disse o nome. */
export type Convidado = { id: string; nome: string; opinioes: Opinioes };

/** A lista como o dono recebe. */
export type ListaDoDono = { convite: string; minhas: Opinioes; convidados: Convidado[] };

/** A lista como o convidado recebe: só o que ele mesmo respondeu. `nome` é '' antes de ele se apresentar. */
export type ListaDoConvidado = { nome: string; minhas: Opinioes };

export const MAXIMO_DO_NOME = 40;
export const MAXIMO_DO_COMENTARIO = 300;

export const ERRO_DO_NOME = 'Escreva só o seu nome, com letras.';

/** O nome sem espaços sobrando, ou '' se não for só letras: ele aparece na tela de outra pessoa. */
export function lerNome(valor: unknown): string {
  const nome = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  return nome.length <= MAXIMO_DO_NOME && /^\p{L}[\p{L}\p{M}' -]*$/u.test(nome) ? nome : '';
}

/**
 * A opinião depois de uma `Resposta`, que pode vir de fora: só entra nota da
 * escala e comentário curto. Sem nada respondido, volta {}.
 */
export function comResposta(opiniao: Opiniao | undefined, resposta: unknown): Opiniao {
  const { gostou, comentario } = { ...opiniao, ...Object(resposta) };
  const notas = { ...opiniao?.notas, ...Object(Object(resposta).notas) };
  const dadas = TOPICOS.map(([topico]) => [topico, notas[topico]]).filter(([, nota]) => ESCALA.includes(nota));
  const texto = typeof comentario === 'string' ? comentario.trim().slice(0, MAXIMO_DO_COMENTARIO) : '';
  return {
    ...(typeof gostou === 'boolean' && { gostou }),
    ...(dadas.length > 0 && { notas: Object.fromEntries(dadas) }),
    ...(texto && { comentario: texto }),
  };
}

/** Média das notas dadas, com uma casa, ou null se não há nenhuma. */
export function mediaDasNotas(opiniao: Opiniao = {}): number | null {
  const dadas = Object.values(opiniao.notas ?? {});
  return dadas.length ? Math.round((dadas.reduce((soma, nota) => soma + nota, 0) / dadas.length) * 10) / 10 : null;
}

/** "4,2". */
export const escreverMedia = (media: number) => media.toFixed(1).replace('.', ',');

/** O veredito de alguém em poucas letras: "👍 4,2". '' para quem não disse se gostou nem deu nota. */
export function resumoDaOpiniao(opiniao: Opiniao = {}): string {
  const media = mediaDasNotas(opiniao);
  const voto = opiniao.gostou === undefined ? '' : opiniao.gostou ? '👍' : '👎';
  return [voto, media === null ? '' : escreverMedia(media)].filter(Boolean).join(' ');
}

/** O mesmo veredito e o comentário, para uma mensagem. Em palavras: o WhatsApp pode trocar emoji que chega por link por "�". */
export function opiniaoPorEscrito(opiniao: Opiniao = {}): string {
  const media = mediaDasNotas(opiniao);
  const voto = opiniao.gostou === undefined ? '' : opiniao.gostou ? 'Gostei' : 'Não gostei';
  const veredito = [voto, media === null ? '' : `Nota ${escreverMedia(media)} de 5`].filter(Boolean).join(' · ');
  return [veredito, opiniao.comentario].filter(Boolean).join('\n');
}
