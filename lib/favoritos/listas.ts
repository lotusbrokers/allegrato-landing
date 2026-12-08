/**
 * As opiniões sobre os imóveis de uma lista de favoritos: as notas do dono e o
 * que responderam as pessoas que ele convidou.
 *
 * Um arquivo JSON por conta, separado do arquivo da conta: quem abre o link de
 * uma lista nunca mexe no arquivo que tem a senha do dono.
 *
 * O nome do arquivo é o `convite`, que vai no link compartilhado. Ele só serve
 * para responder: quem tem o convite não vê as notas do dono, as respostas dos
 * outros nem de quem é a lista. Cada convidado é reconhecido por uma chave que
 * fica num cookie do navegador dele; aqui ela entra embaralhada.
 *
 * Só para código de servidor: grava pelo cofre (lib/favoritos/cofre.ts).
 */
import { cofreDoSite, type Cofre } from './cofre';
import { comResposta, lerConvite, MAXIMO_DE_FAVORITOS, type Convidado, type ListaDoConvidado, type ListaDoDono, type Opinioes } from './regras';

export const MAXIMO_DE_CONVIDADOS = 20;

type Lista = {
  versao: 1;
  /** Do dono. */
  minhas: Opinioes;
  convidados: Record<string, Omit<Convidado, 'id'>>;
};

export type Listas = ReturnType<typeof criarListas>;

/** Junta a resposta ao que a pessoa já disse do imóvel. false se ela já opinou sobre imóveis demais. */
function responder(opinioes: Opinioes, codigo: string, resposta: unknown): boolean {
  const opiniao = comResposta(opinioes[codigo], resposta);
  delete opinioes[codigo];
  if (Object.keys(opiniao).length === 0) return true;
  if (Object.keys(opinioes).length >= MAXIMO_DE_FAVORITOS) return false;
  opinioes[codigo] = opiniao;
  return true;
}

export function criarListas({ assinar, ler, gravar, apagar, emFila }: Cofre) {
  const arquivoDo = (convite: string) => `listas/${convite}.json`;
  const conviteDa = async (conta: string) => (await assinar(`convite:${conta}`)).slice(0, 24);
  const idDoConvidado = (convite: string, chave: string) => assinar(`convidado:${convite}.${chave}`);

  const lerLista = async (convite: string) => (lerConvite(convite) ? ler<Lista>(arquivoDo(convite)) : null);

  /** Lê, muda e grava. false se a lista não existe ou se `mudanca` recusou. */
  const mudar = (convite: string, mudanca: (lista: Lista) => boolean) =>
    emFila(async () => {
      const lista = await lerLista(convite);
      if (!lista || !mudanca(lista)) return false;
      await gravar(arquivoDo(convite), lista);
      return true;
    });

  return {
    /** A lista de quem está conectado. É criada na primeira vez, já com o convite. */
    async doDono(conta: string): Promise<ListaDoDono> {
      const convite = await conviteDa(conta);
      const lista = await emFila(async () => {
        const atual = await lerLista(convite);
        if (atual) return atual;
        const nova: Lista = { versao: 1, minhas: {}, convidados: {} };
        await gravar(arquivoDo(convite), nova);
        return nova;
      });
      return { convite, minhas: lista.minhas, convidados: Object.entries(lista.convidados).map(([id, c]) => ({ id, ...c })) };
    },

    /** `resposta` é uma Resposta, conferida em comResposta. */
    responderComoDono: async (conta: string, codigo: string, resposta: unknown) =>
      mudar(await conviteDa(conta), (lista) => responder(lista.minhas, codigo, resposta)),

    /** O dono tira alguém da lista, com as respostas. */
    tirarConvidado: async (conta: string, id: string) =>
      mudar(await conviteDa(conta), (lista) => delete lista.convidados[id]),

    /** Apaga a lista inteira, quando a conta é apagada: o convite deixa de valer. */
    apagar: async (conta: string) => {
      const convite = await conviteDa(conta);
      return emFila(() => apagar(arquivoDo(convite)));
    },

    /** null se o convite não vale. */
    async doConvidado(convite: string, chave: string): Promise<ListaDoConvidado | null> {
      const lista = await lerLista(convite);
      if (!lista) return null;
      const eu = lista.convidados[await idDoConvidado(convite, chave)];
      return { nome: eu?.nome ?? '', minhas: eu?.opinioes ?? {} };
    },

    /** O convidado diz o nome. false se o convite não vale ou se já há gente demais. */
    async entrar(convite: string, chave: string, nome: string): Promise<boolean> {
      const id = await idDoConvidado(convite, chave);
      return mudar(convite, ({ convidados }) => {
        if (!convidados[id] && Object.keys(convidados).length >= MAXIMO_DE_CONVIDADOS) return false;
        convidados[id] = { nome, opinioes: convidados[id]?.opinioes ?? {} };
        return true;
      });
    },

    /** false se a pessoa ainda não disse o nome, ou se o dono a tirou da lista. */
    async responderComoConvidado(convite: string, chave: string, codigo: string, resposta: unknown): Promise<boolean> {
      const id = await idDoConvidado(convite, chave);
      return mudar(convite, ({ convidados }) => !!convidados[id] && responder(convidados[id].opinioes, codigo, resposta));
    },

    /** O convidado apaga o nome e as respostas dele. */
    async sair(convite: string, chave: string): Promise<boolean> {
      const id = await idDoConvidado(convite, chave);
      return mudar(convite, (lista) => delete lista.convidados[id]);
    },
  };
}

/** As listas do site; null com o cadastro desligado. */
export function listasDoSite(): Listas | null {
  const cofre = cofreDoSite();
  return cofre && criarListas(cofre);
}
