/**
 * Contas dos favoritos: um arquivo JSON por pessoa, no servidor do site.
 *
 * Por que não o Supabase: o site só lê o banco da Dashboard e nunca escreve
 * nele, por regra da Lotus, e a autenticação de lá é a da equipe. Um visitante
 * com login lá dentro passaria a ser usuário do CRM.
 *
 * O que fica guardado é o mínimo para a lista funcionar. Nome, WhatsApp, e-mail
 * e data de nascimento vão para a Dashboard como lead (ver JanelaDeCadastro);
 * aqui ficam só:
 *  - a senha, embaralhada com scrypt, que não tem volta;
 *  - a confirmação, o mesmo com WhatsApp e nascimento: é o que a pessoa informa
 *    para criar outra senha, porque o site não manda e-mail;
 *  - os códigos dos imóveis e as datas do cadastro e do consentimento.
 * O nome do arquivo também é embaralhado, a partir do e-mail e do `segredo` da
 * pasta. Sem o `segredo` ninguém entra mais na própria conta: ele vai junto em
 * qualquer cópia da pasta.
 *
 * Gravação em fila, uma de cada vez no processo, e por troca atômica de arquivo.
 * Arquivo ilegível faz a operação falhar; nada é gravado por cima dele.
 *
 * Só para código de servidor: usa node:fs.
 */
import { createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { toE164 } from '../lead';
import { pastaDasContas } from './pasta.mjs';
import { comMudanca } from './regras';

/** Até quando a pessoa continua conectada: 180 dias, como a escolha de cookies. */
export const SESSAO_EM_SEGUNDOS = 15_552_000;

type Conta = {
  /** Muda junto com o formato ou com o CUSTO, para as contas antigas não serem lidas errado. */
  versao: 1;
  senha: string;
  confirmacao: string;
  favoritos: string[];
  criadaEm: string;
  consentimentoEm: string;
};

export type DadosDoCadastro = {
  email: string;
  telefone: string;
  /** dd/mm/aaaa */
  nascimento: string;
  senha: string;
  /** Sem ele só dá para trocar a senha de uma conta que já existe. */
  consentimento: boolean;
  codigos: string[];
};

/** Quem acabou de entrar: o valor do cookie e a lista completa. */
export type Entrada = { sessao: string; favoritos: string[]; nova: boolean };

export type Contas = {
  /**
   * Cria a conta. Se o e-mail já tem uma e o WhatsApp e o nascimento conferem,
   * troca a senha dela. Devolve null quando não dá para fazer nenhum dos dois.
   */
  cadastrar(dados: DadosDoCadastro, agora?: Date): Promise<Entrada | null>;
  /** null quando o e-mail não tem conta ou a senha não confere. */
  entrar(email: string, senha: string, codigos: string[], agora?: Date): Promise<Entrada | null>;
  /** Dono do cookie; null se ele venceu, a senha mudou ou a conta foi apagada. */
  daSessao(sessao: string | undefined, agora?: Date): Promise<{ id: string; favoritos: string[] } | null>;
  mudarFavoritos(id: string, codigos: string[], favorito: boolean): Promise<string[]>;
  apagar(id: string): Promise<void>;
};

// Recomendação da OWASP para scrypt com 32 MB por conta. O maxmem tem folga
// porque o OpenSSL conta também a memória auxiliar.
const CUSTO = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function derivar(valor: string, sal: Buffer): Promise<Buffer> {
  return new Promise((ok, falha) => scrypt(valor, sal, 32, CUSTO, (e, chave) => (e ? falha(e) : ok(chave))));
}

async function embaralhar(valor: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString('base64url')}.${(await derivar(valor, sal)).toString('base64url')}`;
}

async function confere(valor: string, guardado: string): Promise<boolean> {
  const [sal, chave] = guardado.split('.').map((parte) => Buffer.from(parte, 'base64url'));
  return timingSafeEqual(await derivar(valor, sal), chave);
}

const naoExiste = (e: unknown) => (e as NodeJS.ErrnoException).code === 'ENOENT';

export function criarContas(diretorio: string): Contas {
  const pasta = join(diretorio, 'contas');
  let fila: Promise<unknown> = Promise.resolve();
  let segredo: Promise<string> | null = null;

  /** Criado no primeiro uso e nunca trocado. */
  async function lerSegredo(): Promise<string> {
    const arquivo = join(diretorio, 'segredo');
    await mkdir(pasta, { recursive: true });
    await writeFile(arquivo, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 }).catch((e) => {
      if (e.code !== 'EEXIST') throw e;
    });
    const lido = await readFile(arquivo, 'utf8');
    if (lido.length !== 64) throw new Error(`[favoritos] ${arquivo} ilegível.`);
    return lido;
  }

  async function assinar(texto: string): Promise<string> {
    segredo ??= lerSegredo();
    try {
      return createHmac('sha256', await segredo).update(texto).digest('hex');
    } catch (e) {
      segredo = null; // a próxima requisição tenta ler de novo
      throw e;
    }
  }

  const idDoEmail = (email: string) => assinar(`email:${email.trim().toLowerCase()}`);
  const arquivoDa = (id: string) => join(pasta, `${id}.json`);

  async function ler(id: string): Promise<Conta | null> {
    let texto: string;
    try {
      texto = await readFile(arquivoDa(id), 'utf8');
    } catch (e) {
      if (naoExiste(e)) return null;
      throw e;
    }
    const conta = JSON.parse(texto) as Conta;
    if (conta.versao !== 1) throw new Error(`[favoritos] conta ${id} com versão desconhecida.`);
    return conta;
  }

  async function gravar(id: string, conta: Conta): Promise<void> {
    const temporario = `${arquivoDa(id)}.${randomUUID()}.tmp`;
    await writeFile(temporario, JSON.stringify(conta), { mode: 0o600 });
    await rename(temporario, arquivoDa(id));
  }

  function emFila<T>(tarefa: () => Promise<T>): Promise<T> {
    const vez = fila.then(tarefa);
    // A fila segue mesmo se esta tarefa falhar; o erro vai para quem chamou.
    fila = vez.catch(() => undefined);
    return vez;
  }

  // O hash da senha entra na assinatura: trocar a senha encerra as sessões abertas.
  const assinaturaDaSessao = (id: string, vence: string, conta: Conta) => assinar(`sessao:${id}.${vence}.${conta.senha}`);

  async function abrirSessao(id: string, conta: Conta, agora: Date, nova: boolean): Promise<Entrada> {
    const vence = String(Math.floor(agora.getTime() / 1000) + SESSAO_EM_SEGUNDOS);
    return { sessao: `${id}.${vence}.${await assinaturaDaSessao(id, vence, conta)}`, favoritos: conta.favoritos, nova };
  }

  async function cadastrar(dados: DadosDoCadastro, agora = new Date()): Promise<Entrada | null> {
    const id = await idDoEmail(dados.email);
    const quemE = `${toE164(dados.telefone)} ${dados.nascimento}`;
    const [senha, confirmacao] = await Promise.all([embaralhar(dados.senha), embaralhar(quemE)]);

    return emFila(async () => {
      const atual = await ler(id);
      const podeSeguir = atual ? await confere(quemE, atual.confirmacao) : dados.consentimento;
      if (!podeSeguir) return null;

      const data = agora.toISOString();
      const base: Omit<Conta, 'senha'> = atual ?? { versao: 1, confirmacao, favoritos: [], criadaEm: data, consentimentoEm: data };
      const conta: Conta = { ...base, senha, favoritos: comMudanca(base.favoritos, dados.codigos, true) };
      await gravar(id, conta);
      return abrirSessao(id, conta, agora, !atual);
    });
  }

  async function entrar(email: string, senha: string, codigos: string[], agora = new Date()): Promise<Entrada | null> {
    const id = await idDoEmail(email);
    const conta = await ler(id);
    if (!conta || !(await confere(senha, conta.senha))) return null;
    // Favorito salvo neste navegador antes de entrar passa para a conta.
    const favoritos = codigos.length ? await mudarFavoritos(id, codigos, true) : conta.favoritos;
    return abrirSessao(id, { ...conta, favoritos }, agora, false);
  }

  async function daSessao(sessao: string | undefined, agora = new Date()) {
    // O formato é conferido antes de o id virar nome de arquivo.
    const [, id, vence, assinatura] = /^([0-9a-f]{64})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(sessao ?? '') ?? [];
    if (!id || Number(vence) * 1000 < agora.getTime()) return null;
    const conta = await ler(id);
    if (!conta) return null;
    const esperada = await assinaturaDaSessao(id, vence, conta);
    return timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada)) ? { id, favoritos: conta.favoritos } : null;
  }

  function mudarFavoritos(id: string, codigos: string[], favorito: boolean): Promise<string[]> {
    return emFila(async () => {
      const conta = await ler(id);
      if (!conta) throw new Error('[favoritos] a conta foi apagada.');
      const favoritos = comMudanca(conta.favoritos, codigos, favorito);
      await gravar(id, { ...conta, favoritos });
      return favoritos;
    });
  }

  const apagar = (id: string) => emFila(() => rm(arquivoDa(id), { force: true }));

  return { cadastrar, entrar, daSessao, mudarFavoritos, apagar };
}

let doServidor: Contas | null = null;

/** As contas do site, com uma fila só para todas as requisições; null com o cadastro desligado. */
export function contasDoSite(): Contas | null {
  const diretorio = pastaDasContas();
  if (!diretorio) return null;
  doServidor ??= criarContas(diretorio);
  return doServidor;
}
