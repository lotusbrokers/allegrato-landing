/**
 * Onde fica cada imóvel, guardado para depois que ele sair do site.
 *
 * Vendido ou retirado, o imóvel some da view portal_imoveis e o site fica só
 * com o código dele. Com o condomínio e o bairro guardados, quem ainda chega
 * pelo endereço antigo vai para uma página parecida com o que procurava
 * (lib/imovel-que-saiu.ts).
 *
 * Um arquivo JSON por imóvel, gravado quando a página dele é gerada: no máximo
 * uma vez por hora. A pasta fica ao lado da dos favoritos, no mesmo volume do
 * Easypanel (docs/favoritos.md), e se refaz sozinha se for apagada. Sem volume,
 * ou com o arquivo ilegível, o destino é a busca do mesmo tipo.
 *
 * Por que não o Supabase: o site só lê o banco da Dashboard, por regra da Lotus.
 *
 * Só para código de servidor: usa node:fs.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pastaDasContas } from './favoritos/pasta.mjs';

/** Os campos do cadastro (ImovelRow) que dizem onde o imóvel fica. */
export type LugarDoImovel = {
  condominio_id: string | null;
  bairro: string | null;
  cidade: string | null;
};

/** O código chega pelo endereço da página: fora deste formato, não vira nome de arquivo. */
const CODIGO = /^[A-Za-z0-9][\w-]{0,23}$/;

function pastaDosImoveis(): string | null {
  const favoritos = pastaDasContas();
  return favoritos ? join(dirname(favoritos), 'imoveis') : null;
}

/** Falha de gravação só vai para o log: a página do imóvel não depende disto. */
export async function guardarLugar(
  codigo: string,
  { condominio_id, bairro, cidade }: LugarDoImovel,
  pasta: string | null = pastaDosImoveis(),
): Promise<void> {
  if (!pasta || !CODIGO.test(codigo)) return;
  try {
    await mkdir(pasta, { recursive: true });
    await writeFile(join(pasta, `${codigo}.json`), JSON.stringify({ condominio_id, bairro, cidade }));
  } catch (e) {
    console.error(`[guardarLugar] ${codigo}:`, (e as Error).message);
  }
}

/** null quando o imóvel saiu antes de o site guardar o lugar dele. */
export async function lugarGuardado(
  codigo: string,
  pasta: string | null = pastaDosImoveis(),
): Promise<LugarDoImovel | null> {
  if (!pasta || !CODIGO.test(codigo)) return null;
  try {
    return JSON.parse(await readFile(join(pasta, `${codigo}.json`), 'utf8')) as LugarDoImovel;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') console.error(`[lugarGuardado] ${codigo}:`, (e as Error).message);
    return null;
  }
}
