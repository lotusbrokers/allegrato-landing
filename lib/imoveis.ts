import { supabase, TENANT_ID } from './supabase';
import { resumoDescricao } from './resumo-imovel';
import { imovelDoGuia } from './bairros-taxonomia';
import { formatValor } from './formatar-valor';
import { tratarFalhaDoBanco } from './falha-do-banco';

// Camada de dados dos IMÓVEIS do Portal.
// Fonte: view pública portal_imoveis (Supabase, leitura anônima, RLS por
// status_aprovacao='aprovado'). Rotas dinâmicas /lotus-imovel/[codigo].
// Identificador da rota = codigo_imovel (ex "CA054") — URL amigável, único por tenant.

export type FotoImovel = { id?: string; url: string; legenda?: string; isCapa?: boolean };

export type ImovelRow = {
  id: string;
  tenant_id: string;
  codigo_imovel: string;
  titulo: string | null;
  tipo: string | null;
  tipo_simplificado: string | null;
  finalidade: string | null;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
  area_total: number | null;
  area_util: number | null;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  salas: number | null;
  valor_venda: number | null;
  valor_locacao: number | null;
  valor_condominio: number | null;
  valor_iptu: number | null;
  descricao: string | null;
  fotos: FotoImovel[] | null;
  metragem_m2: number | null;
  condominio_id: string | null;
  link_video: string | null;
  tour_virtual: string | null;
  /** Selos marcados no dashboard. Ordenam "Oportunidades da semana" na home. */
  destaque: boolean | null;
  super_destaque: boolean | null;
  /** Exclusividade de venda com a Lotus. Define quem entra na vitrine da home. */
  exclusivo: boolean | null;
};

function capaUrl(fotos: FotoImovel[] | null): string | null {
  if (!fotos || fotos.length === 0) return null;
  return (fotos.find((f) => f.isCapa) ?? fotos[0]).url ?? null;
}

export type ImovelCard = {
  codigo: string;
  titulo: string | null;
  bairro: string | null;
  cidade: string | null;
  capa: string | null;
  valor: number | null;
};

export function toCard(row: ImovelRow): ImovelCard {
  return {
    codigo: row.codigo_imovel,
    titulo: row.titulo,
    bairro: row.bairro,
    cidade: row.cidade,
    capa: capaUrl(row.fotos),
    valor: row.valor_venda || row.valor_locacao || null,
  };
}

// formatValor mora em lib/formatar-valor, sem o client do Supabase, para os
// componentes 'use client' importarem de lá. Reexportado aqui para quem já
// importa de lib/imoveis.
export { formatValor };

const SELECT_FULL =
  'id, tenant_id, codigo_imovel, titulo, tipo, tipo_simplificado, finalidade, logradouro, numero, bairro, cidade, estado, cep, area_total, area_util, quartos, suites, banheiros, vagas, salas, valor_venda, valor_locacao, valor_condominio, valor_iptu, descricao, fotos, metragem_m2, condominio_id, link_video, tour_virtual, destaque, super_destaque, exclusivo';

/* ------------------------------------------------------------------ */
/* Busca (/lotus-busca) — imóveis reais aprovados, formato da UI        */
/* ------------------------------------------------------------------ */

// Formato consumido pela página de busca. Espelha o shape que o componente
// LotusBusca já esperava (antes vinha de dados mock), agora derivado do banco.
export type ImovelBusca = {
  id: string; // = codigo_imovel (usado no href /lotus-imovel/[codigo])
  codigo: string;
  fin: 'comprar' | 'alugar';
  type: string;
  neighborhood: string;
  city: string;
  beds: number;
  area: number;
  vagas: number;
  priceNum: number;
  price: string; // valor formatado (ex "R$ 790.000")
  pinLabel: string; // rótulo curto do pin do mapa (ex "R$ 790k")
  badge: string; // selo opcional ("Lotus Listing")
  /** Descrição integral, como veio do dash. A página do imóvel usa esta. */
  desc: string;
  /** Trecho curto de `desc`, para o card da listagem. Ver resumoDescricao. */
  resumo: string;
  img: string; // capa (url do Storage) ou '' (fallback gradiente)
  slot: string;
  x: string; // posição do pin no mapa decorativo (derivada do código)
  y: string;
  recent: number; // score p/ ordenação "mais recentes" (derivado)
  /**
   * Peso do selo: 2 = super destaque, 1 = destaque, 0 = sem selo.
   *
   * Número e não dois booleanos porque o único uso é ordenar, e comparar um
   * número é mais simples de ler do que desempatar duas flags em toda chamada.
   */
  destaque: 0 | 1 | 2;
  /** Imóvel com exclusividade Lotus. É o filtro da vitrine da home. */
  exclusivo: boolean;
  /** Id do condomínio no cadastro, ou null. A home conta os imóveis à venda por condomínio (lib/home-listas). */
  condominioId: string | null;
};

export { resumoDescricao };

/** Mapeia finalidade do banco -> aba da busca. Aceita venda/locação/aluguel. */
function finalidadeToAba(finalidade: string | null): 'comprar' | 'alugar' {
  return /loca|alug/i.test(finalidade ?? '') ? 'alugar' : 'comprar';
}

/** Rótulo curto de preço p/ o pin ("R$ 790k", "R$ 1,2 mi", "R$ 2,8k/mês"). */
function pinLabelDe(valor: number, aluguel: boolean): string {
  if (!valor || valor <= 0) return 'Consultar';
  if (aluguel) return 'R$ ' + Math.round(valor / 1000) + 'k';
  if (valor >= 1_000_000) {
    return 'R$ ' + (valor / 1_000_000).toFixed(valor % 1_000_000 === 0 ? 0 : 1).replace('.', ',') + ' mi';
  }
  return 'R$ ' + Math.round(valor / 1000) + 'k';
}

/** Posição x/y determinística do pin (0..1 estável por código, sem lat/lng real). */
function pinXY(codigo: string): { x: string; y: string } {
  let h = 0;
  for (let i = 0; i < codigo.length; i++) h = (h * 31 + codigo.charCodeAt(i)) | 0;
  const h2 = Math.abs(h);
  const x = 16 + (h2 % 68); // 16%..84%
  const y = 18 + ((Math.floor(h2 / 68)) % 60); // 18%..78%
  return { x: x + '%', y: y + '%' };
}

function toBusca(row: ImovelRow, index: number): ImovelBusca {
  const aluguel = finalidadeToAba(row.finalidade) === 'alugar';
  const valor = (aluguel ? row.valor_locacao : row.valor_venda) || row.valor_venda || row.valor_locacao || 0;
  const area = row.area_util || row.area_total || row.metragem_m2 || 0;
  const tipo = row.tipo || (row.tipo_simplificado ? row.tipo_simplificado[0].toUpperCase() + row.tipo_simplificado.slice(1) : 'Imóvel');
  const { x, y } = pinXY(row.codigo_imovel);
  return {
    id: row.codigo_imovel,
    codigo: row.codigo_imovel,
    fin: aluguel ? 'alugar' : 'comprar',
    type: tipo,
    neighborhood: row.bairro ?? '',
    city: row.cidade ?? '',
    beds: row.quartos ?? row.suites ?? 0,
    area,
    vagas: row.vagas ?? 0,
    priceNum: valor,
    price: formatValor(valor) + (aluguel && valor > 0 ? '/mês' : ''),
    pinLabel: pinLabelDe(valor, aluguel),
    badge: '',
    desc: row.descricao?.trim() ?? '',
    resumo: resumoDescricao(row.descricao),
    img: capaUrl(row.fotos) ?? '',
    slot: 'busca-' + row.codigo_imovel,
    x,
    y,
    recent: index, // ordem de retorno do banco = proxy de "mais recentes"
    destaque: row.super_destaque ? 2 : row.destaque ? 1 : 0,
    exclusivo: row.exclusivo === true,
    condominioId: row.condominio_id ?? null,
  };
}

/**
 * Os imóveis que abrem a vitrine "Oportunidades da semana" da home.
 *
 * Só EXCLUSIVOS, por decisão da Lotus (28/09/2026): a vitrine da home é para o
 * que só se acha aqui. O filtro é a flag exclusivo do dashboard, então a
 * vitrine se edita lá, sem deploy — mas ela também encolhe sozinha se as
 * exclusividades acabarem, e nesse caso a seção some da home em vez de virar
 * uma fileira de qualquer imóvel.
 *
 * Entre os exclusivos, a ordem ainda é a dos selos: super destaque na frente,
 * depois destaque, depois os demais na ordem do banco (proxy de recentes).
 *
 * Só entra imóvel com foto: card sem imagem numa vitrine horizontal vira um
 * bloco de gradiente no meio da fileira. Mesmo critério das outras vitrines.
 */
export function oportunidadesDaSemana(imoveis: ImovelBusca[], limite = 10): ImovelBusca[] {
  return imoveis
    .filter((i) => i.exclusivo && i.img)
    .slice()
    .sort((a, b) => b.destaque - a.destaque || a.recent - b.recent)
    .slice(0, limite);
}

// Falha do Supabase nas listas abaixo: no servidor de produção elas lançam, e a
// página ISR segue com a versão anterior; no build e no dev, lista vazia
// (lib/falha-do-banco.ts). Devolvendo vazio sempre, uma queda deixava a busca, as
// páginas de cidade e a home 1 h no cache sem nenhum imóvel. Página montada a cada
// visita não tem versão anterior para servir: nela, quem chama põe o .catch.

/**
 * Imóveis de um condomínio, para a página dele.
 *
 * Até hoje aquela seção mostrava quatro cards INVENTADOS — fotos de outros
 * empreendimentos e "Consulte metragem e vagas" — em todas as 49 páginas,
 * porque a busca por condomínio não existia quando a página foi portada. Existe
 * agora: portal_imoveis tem condominio_id.
 *
 * Devolve lista vazia quando não há nenhum, e é a página que decide o que
 * mostrar no lugar. Hoje 8 dos 49 condomínios têm imóvel cadastrado.
 */
export async function getImoveisDoCondominio(
  condominioId: string,
  limite = 6,
): Promise<ImovelBusca[]> {
  const { data, error } = await supabase
    .from('portal_imoveis')
    .select(SELECT_FULL)
    .eq('tenant_id', TENANT_ID)
    .eq('condominio_id', condominioId);
  if (error) return tratarFalhaDoBanco('getImoveisDoCondominio', error, []);
  return (data as unknown as ImovelRow[])
    .map((row, i) => toBusca(row, i))
    .filter((i) => i.img)
    .slice(0, limite);
}

/** Imóveis reais aprovados (RLS status_aprovacao='aprovado') p/ a busca. */
export async function getImoveisBusca(): Promise<ImovelBusca[]> {
  const { data, error } = await supabase
    .from('portal_imoveis')
    .select(SELECT_FULL)
    .eq('tenant_id', TENANT_ID);
  if (error) return tratarFalhaDoBanco('getImoveisBusca', error, []);
  return (data as unknown as ImovelRow[]).map((row, i) => toBusca(row, i));
}

/** Imóveis reais aprovados de um bairro específico (para /lotus-bairro/[slug]). */
export async function getImoveisPorBairro(
  guia: { nome: string; cidade: string },
  limite = 4
): Promise<ImovelBusca[]> {
  // O guia procura por si E pelos sub-bairros que pertencem a ele, na mesma
  // cidade: o cadastro grava o nivel mais especifico ("Jardim Ermida II").
  // Mesmo criterio das contagens da home e de /lotus-bairro (imovelDoGuia).
  const todos = await getImoveisBusca();
  return todos.filter((im) => imovelDoGuia(im, guia)).slice(0, limite);
}

// Um imóvel por codigo_imovel (para a rota /lotus-imovel/[codigo]).
export async function getImovel(codigo: string): Promise<ImovelRow | null> {
  try {
    return await getImovelPublicado(codigo);
  } catch (e) {
    console.error('[getImovel] erro Supabase:', (e as Error).message);
    return null;
  }
}

/**
 * Como getImovel, mas separa "o banco não tem este código" (null) de "a
 * leitura falhou" (lança). A página pública precisa da diferença: o código que
 * saiu do ar vai para outra página (lib/imovel-que-saiu.ts), e um tropeço do banco
 * não pode mandar para lá um imóvel que existe. Lançando, a revalidação falha
 * e o cache segue com a versão anterior da página.
 */
export async function getImovelPublicado(codigo: string): Promise<ImovelRow | null> {
  const { data, error } = await supabase
    .from('portal_imoveis')
    .select(SELECT_FULL)
    .eq('tenant_id', TENANT_ID)
    .eq('codigo_imovel', codigo)
    .maybeSingle();

  if (error) throw new Error(`[getImovelPublicado] ${codigo}: ${error.message}`);
  return (data as unknown as ImovelRow) ?? null;
}

// Todos os códigos aprovados (para generateStaticParams).
export async function getImovelCodigos(): Promise<string[]> {
  return (await getImovelCodigosComData()).map((r) => r.codigo);
}

/**
 * Código + data real de alteração, para o lastmod do sitemap.
 *
 * O lastmod anterior era a hora de gerar o arquivo: igual para todas as URLs e
 * mudando sozinho a cada revalidação. O Google só usa o campo enquanto ele é
 * confiável, e um sitemap que diz que tudo mudou agora ensina o contrário.
 */
export async function getImovelCodigosComData(): Promise<{ codigo: string; atualizadoEm: string | null }[]> {
  const { data, error } = await supabase
    .from('portal_imoveis')
    .select('codigo_imovel, updated_at')
    .eq('tenant_id', TENANT_ID);
  if (error) return tratarFalhaDoBanco('getImovelCodigosComData', error, []);
  return (data as { codigo_imovel: string; updated_at: string | null }[]).map((r) => ({
    codigo: r.codigo_imovel,
    atualizadoEm: r.updated_at ?? null,
  }));
}

// Cards resumidos (relacionados / listagem). Exclui opcionalmente um código.
export async function getImoveisCards(excludeCodigo?: string): Promise<ImovelCard[]> {
  const { data, error } = await supabase
    .from('portal_imoveis')
    .select('id, tenant_id, codigo_imovel, titulo, bairro, cidade, fotos, valor_venda, valor_locacao')
    .eq('tenant_id', TENANT_ID);
  if (error) return tratarFalhaDoBanco('getImoveisCards', error, []);
  return (data as ImovelRow[])
    .filter((r) => r.codigo_imovel !== excludeCodigo)
    .map(toCard);
}
