'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exigirCorretor } from '@/lib/area-do-corretor/sessao';
import { adicionarImovelNaPagina, salvarImovelDaPagina, salvarMensagem, tirarImovelDaPagina } from '@/lib/cliente-corretor';
import { lerSimulacao } from '@/lib/cliente-simulacao';
import { getImoveisBusca } from '@/lib/imoveis';
import type { AvisoDoEditor } from './avisos';

// Ações do editor da página do cliente. A sessão é a do corretor: a RLS do
// banco recusa página que não é dele (ver lib/cliente-corretor).

const FORMATO_DO_CODIGO = /^[A-Z]{1,4}\d{1,8}$/;
const texto = (f: FormData, campo: string, max: number) => String(f.get(campo) ?? '').trim().slice(0, max);
const codigoDe = (f: FormData) => texto(f, 'codigo', 12).toUpperCase();
const ordemDe = (f: FormData) => Math.max(0, Math.round(Number(texto(f, 'ordem', 4)) || 0));

/** Atualiza o editor. Com aviso, volta ao topo, onde ele aparece. */
function terminar(paginaId: string, aviso: AvisoDoEditor | null): void {
  const editor = `/area-do-corretor/clientes/${paginaId}`;
  revalidatePath(editor);
  if (aviso) redirect(`${editor}?aviso=${aviso}`);
}

export async function adicionarImovel(paginaId: string, formulario: FormData): Promise<void> {
  await exigirCorretor();
  const codigo = codigoDe(formulario);
  // Só imóvel publicado no site: código errado não vira cartão vazio na página do cliente.
  const publicados = FORMATO_DO_CODIGO.test(codigo) ? await getImoveisBusca().catch(() => []) : [];
  if (!publicados.some((i) => i.codigo.toUpperCase() === codigo)) return terminar(paginaId, 'codigo');
  terminar(paginaId, (await adicionarImovelNaPagina(paginaId, codigo, ordemDe(formulario))) ? null : 'erro');
}

export async function salvarImovel(paginaId: string, formulario: FormData): Promise<void> {
  await exigirCorretor();
  const codigo = codigoDe(formulario);
  if (!FORMATO_DO_CODIGO.test(codigo)) return;
  const simulacao = lerSimulacao(formulario);
  const salvou = await salvarImovelDaPagina(paginaId, codigo, {
    ordem: ordemDe(formulario),
    por_que_combina: texto(formulario, 'por_que_combina', 800) || null,
    // Incompleta não entra, e a que já estava anexada continua.
    ...(simulacao === 'incompleta' ? {} : { simulacao }),
  });
  if (!salvou) return terminar(paginaId, 'erro');
  terminar(paginaId, simulacao === 'incompleta' ? 'simulacao' : null);
}

export async function tirarImovel(paginaId: string, codigo: string): Promise<void> {
  await exigirCorretor();
  if (!FORMATO_DO_CODIGO.test(codigo)) return;
  terminar(paginaId, (await tirarImovelDaPagina(paginaId, codigo)) ? null : 'erro');
}

export async function salvarRecado(paginaId: string, formulario: FormData): Promise<void> {
  await exigirCorretor();
  terminar(paginaId, (await salvarMensagem(paginaId, texto(formulario, 'mensagem', 600) || null)) ? null : 'erro');
}
