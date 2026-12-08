/**
 * O lado do corretor do Site do Cliente, na Área do Corretor: gerar a página a
 * partir do lead e editar a seleção. Só servidor.
 *
 * Usa a SESSÃO do corretor (o login da Dash), nunca a chave pública: quem
 * decide o que ele vê e edita é a RLS do banco (só as páginas dele, ou todas
 * para os papéis de gestão; ver supabase/migrations/0007). No modo de teste
 * (lib/cliente-banco), tudo opera sobre a página de exemplo em memória.
 */
import { clienteDaSessao } from './area-do-corretor/sessao';
import { modoDeTeste } from './cliente-banco';
import { PAGINA_DE_TESTE } from './cliente-banco-teste';
import type { ImovelDaPagina, ModoDaPagina } from './cliente-tipos';

export type LeadParaPagina = { id: string; nome: string; pagina: { id: string; slug: string; token: string } | null };
export type PaginaGerada = { id: string; slug: string; token: string };

export type PaginaDoCorretor = {
  id: string;
  slug: string;
  token: string;
  modo: ModoDaPagina;
  mensagem: string | null;
  consentimento_em: string | null;
  imoveis: ImovelDaPagina[];
  favoritos: string[];
  votos: { codigo: string; voto: 1 | -1; quem: string }[];
  eventos: { tipo: string; codigo_imovel: string | null; duracao_ms: number | null; ocorrido_em: string }[];
  avisos: { tipo: string; dia: string; codigo_imovel: string | null; entregue_em: string | null }[];
};

const P = PAGINA_DE_TESTE;

export async function leadParaPagina(leadId: string): Promise<LeadParaPagina | null> {
  if (modoDeTeste()) {
    return leadId === P.leadId ? { id: P.leadId, nome: P.nomeDoLead, pagina: { id: P.id, slug: P.slug, token: P.token } } : null;
  }
  const { data, error } = await (await clienteDaSessao()).rpc('lead_para_pagina', { p_lead_id: leadId });
  if (error) console.error('[site-do-cliente] lead_para_pagina:', error.message);
  return (data as LeadParaPagina | null) ?? null;
}

export async function gerarPagina(leadId: string, slugs: string[]): Promise<PaginaGerada | null> {
  if (modoDeTeste()) return leadId === P.leadId ? { id: P.id, slug: P.slug, token: P.token } : null;
  const { data, error } = await (await clienteDaSessao()).rpc('gerar_pagina_do_cliente', { p_lead_id: leadId, p_slugs: slugs });
  if (error) console.error('[site-do-cliente] gerar_pagina_do_cliente:', error.message);
  return (data as PaginaGerada | null) ?? null;
}

export async function minhasPaginas(): Promise<{ id: string; slug: string; criada_em: string }[]> {
  if (modoDeTeste()) return [{ id: P.id, slug: P.slug, criada_em: new Date().toISOString() }];
  const { data, error } = await (await clienteDaSessao())
    .from('cliente_paginas')
    .select('id, slug, criada_em')
    .is('remocao_pedida_em', null)
    .order('criada_em', { ascending: false });
  if (error) console.error('[site-do-cliente] cliente_paginas:', error.message);
  return data ?? [];
}

export async function paginaDoCorretor(id: string): Promise<PaginaDoCorretor | null> {
  if (modoDeTeste()) {
    if (id !== P.id) return null;
    return {
      id: P.id,
      slug: P.slug,
      token: P.token,
      modo: P.modo,
      mensagem: P.mensagem,
      consentimento_em: P.consentimentoEm,
      imoveis: [...P.imoveis].sort((a, b) => a.ordem - b.ordem),
      favoritos: [...P.favoritos],
      votos: P.votos.map((v) => ({ codigo: v.codigo, voto: v.voto, quem: v.quem })),
      eventos: P.eventos.map((e) => ({ tipo: e.tipo, codigo_imovel: e.codigo, duracao_ms: e.duracaoMs, ocorrido_em: e.em.toISOString() })).reverse(),
      avisos: P.avisos.map((a) => ({ tipo: a.tipo, dia: a.dia, codigo_imovel: a.codigo_imovel, entregue_em: null })),
    };
  }
  const supabase = await clienteDaSessao();
  const { data: pagina } = await supabase
    .from('cliente_paginas')
    .select('id, slug, token, modo, mensagem, consentimento_em')
    .eq('id', id)
    .maybeSingle();
  if (!pagina) return null;
  const [imoveis, favoritos, votos, convidados, eventos, avisos] = await Promise.all([
    supabase.from('cliente_pagina_imoveis').select('codigo_imovel, ordem, por_que_combina, simulacao').eq('pagina_id', id).order('ordem'),
    supabase.from('cliente_pagina_favoritos').select('codigo_imovel').eq('pagina_id', id).order('ordem'),
    supabase.from('cliente_pagina_votos').select('codigo_imovel, voto, convidado_id').eq('pagina_id', id),
    supabase.from('cliente_pagina_convidados').select('id, nome').eq('pagina_id', id),
    supabase.from('cliente_pagina_eventos').select('tipo, codigo_imovel, duracao_ms, ocorrido_em').eq('pagina_id', id).order('ocorrido_em', { ascending: false }).limit(200),
    supabase.from('cliente_pagina_avisos').select('tipo, dia, codigo_imovel, entregue_em').eq('pagina_id', id).order('dia', { ascending: false }),
  ]);
  const nomes = new Map((convidados.data ?? []).map((c) => [c.id as string, c.nome as string]));
  return {
    ...(pagina as Omit<PaginaDoCorretor, 'imoveis' | 'favoritos' | 'votos' | 'eventos' | 'avisos'>),
    imoveis: (imoveis.data ?? []).map((i) => ({ codigo: i.codigo_imovel, ordem: i.ordem, por_que_combina: i.por_que_combina, simulacao: i.simulacao })),
    favoritos: (favoritos.data ?? []).map((f) => f.codigo_imovel as string),
    votos: (votos.data ?? []).map((v) => ({ codigo: v.codigo_imovel, voto: v.voto, quem: v.convidado_id ? nomes.get(v.convidado_id) ?? 'Convidado' : 'Cliente' })),
    eventos: eventos.data ?? [],
    avisos: avisos.data ?? [],
  };
}

/** Põe um imóvel na seleção. O que já está nela fica como está, com o texto e a simulação. */
export async function adicionarImovelNaPagina(paginaId: string, codigo: string, ordem: number): Promise<boolean> {
  if (modoDeTeste()) {
    if (paginaId !== P.id) return false;
    if (!P.imoveis.some((i) => i.codigo === codigo)) P.imoveis.push({ codigo, ordem, por_que_combina: null, simulacao: null });
    return true;
  }
  const { error } = await (await clienteDaSessao())
    .from('cliente_pagina_imoveis')
    .upsert({ pagina_id: paginaId, codigo_imovel: codigo, ordem }, { onConflict: 'pagina_id,codigo_imovel', ignoreDuplicates: true });
  if (error) console.error('[site-do-cliente] adicionar imóvel:', error.message);
  return !error;
}

/** Muda um imóvel que já está na seleção. Sem `simulacao`, a que está anexada continua. */
export async function salvarImovelDaPagina(
  paginaId: string,
  codigo: string,
  dados: Pick<ImovelDaPagina, 'ordem' | 'por_que_combina'> & Partial<Pick<ImovelDaPagina, 'simulacao'>>,
): Promise<boolean> {
  if (modoDeTeste()) {
    if (paginaId !== P.id) return false;
    P.imoveis = P.imoveis.map((i) => (i.codigo === codigo ? { ...i, ...dados } : i));
    return true;
  }
  const { error } = await (await clienteDaSessao()).from('cliente_pagina_imoveis').update(dados).eq('pagina_id', paginaId).eq('codigo_imovel', codigo);
  if (error) console.error('[site-do-cliente] salvar imóvel:', error.message);
  return !error;
}

export async function tirarImovelDaPagina(paginaId: string, codigo: string): Promise<boolean> {
  if (modoDeTeste()) {
    if (paginaId !== P.id) return false;
    P.imoveis = P.imoveis.filter((i) => i.codigo !== codigo);
    return true;
  }
  const { error } = await (await clienteDaSessao()).from('cliente_pagina_imoveis').delete().eq('pagina_id', paginaId).eq('codigo_imovel', codigo);
  if (error) console.error('[site-do-cliente] tirar imóvel:', error.message);
  return !error;
}

export async function salvarMensagem(paginaId: string, mensagem: string | null): Promise<boolean> {
  if (modoDeTeste()) {
    if (paginaId !== P.id) return false;
    P.mensagem = mensagem;
    return true;
  }
  const { error } = await (await clienteDaSessao())
    .from('cliente_paginas')
    .update({ mensagem, atualizada_em: new Date().toISOString() })
    .eq('id', paginaId);
  if (error) console.error('[site-do-cliente] salvar mensagem:', error.message);
  return !error;
}
