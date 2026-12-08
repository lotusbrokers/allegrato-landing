/**
 * A pasta dos favoritos no servidor: os arquivos JSON das contas e das listas, e
 * o `segredo`, que assina as sessões e dá nome aos arquivos.
 *
 * Gravação em fila, uma de cada vez no processo, e por troca atômica de arquivo.
 * Arquivo ilegível faz a operação falhar; nada é gravado por cima dele.
 *
 * Só para código de servidor: usa node:fs.
 */
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pastaDasContas } from './pasta.mjs';

export type Cofre = ReturnType<typeof criarCofre>;

export function criarCofre(diretorio: string) {
  let fila: Promise<unknown> = Promise.resolve();
  let segredo: Promise<string> | null = null;

  /** Criado no primeiro uso e nunca trocado. */
  async function lerSegredo(): Promise<string> {
    const arquivo = join(diretorio, 'segredo');
    await mkdir(diretorio, { recursive: true });
    await writeFile(arquivo, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 }).catch((e) => {
      if (e.code !== 'EEXIST') throw e;
    });
    const lido = await readFile(arquivo, 'utf8');
    if (lido.length !== 64) throw new Error(`[favoritos] ${arquivo} ilegível.`);
    return lido;
  }

  /** 64 caracteres que só este servidor sabe calcular a partir do texto. */
  async function assinar(texto: string): Promise<string> {
    segredo ??= lerSegredo();
    try {
      return createHmac('sha256', await segredo).update(texto).digest('hex');
    } catch (e) {
      segredo = null; // a próxima requisição tenta ler de novo
      throw e;
    }
  }

  /** O conteúdo do arquivo, ou null se ele não existe. */
  async function ler<T extends { versao: 1 }>(arquivo: string): Promise<T | null> {
    let texto: string;
    try {
      texto = await readFile(join(diretorio, arquivo), 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw e;
    }
    const conteudo = JSON.parse(texto) as T;
    if (conteudo.versao !== 1) throw new Error(`[favoritos] ${arquivo} com versão desconhecida.`);
    return conteudo;
  }

  async function gravar<T extends { versao: 1 }>(arquivo: string, conteudo: T): Promise<void> {
    const destino = join(diretorio, arquivo);
    const temporario = `${destino}.${randomUUID()}.tmp`;
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(temporario, JSON.stringify(conteudo), { mode: 0o600 });
    await rename(temporario, destino);
  }

  const apagar = (arquivo: string) => rm(join(diretorio, arquivo), { force: true });

  /** Uma tarefa por vez, para ler, mudar e gravar sem outra no meio. */
  function emFila<T>(tarefa: () => Promise<T>): Promise<T> {
    const vez = fila.then(tarefa);
    // A fila segue mesmo se esta tarefa falhar; o erro vai para quem chamou.
    fila = vez.catch(() => undefined);
    return vez;
  }

  return { assinar, ler, gravar, apagar, emFila };
}

// No globalThis porque o build pode dar a cada rota a sua cópia deste módulo, e
// duas filas não protegem o mesmo arquivo.
const doProcesso = globalThis as { cofreDosFavoritos?: Cofre };

/** O cofre do site, um só para todas as requisições; null com o cadastro desligado. */
export function cofreDoSite(): Cofre | null {
  const diretorio = pastaDasContas();
  if (!diretorio) return null;
  doProcesso.cofreDosFavoritos ??= criarCofre(diretorio);
  return doProcesso.cofreDosFavoritos;
}
