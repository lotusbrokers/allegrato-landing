'use client';
import { footerLegalLine } from '@/lib/site';
import { juntarEndereco } from '@/lib/endereco';
import { imagemOtimizada, logoLotus } from '@/lib/imagem-otimizada';
import { demonstrativoDe, temAreaDeTerreno } from '@/lib/tipologia';
import MapaEmbed from './MapaEmbed';
import { useFavoritos } from './favoritos/useFavoritos';
import { guiaDoBairro } from '@/lib/bairros';
import { paginaDaCidade } from '@/lib/recortes-busca';

/**
 * LotusImovel — porte 1:1 de lotus-imovel/index.html (mecanismo dc-runtime) para React,
 * agora PARAMETRIZADO por imóvel (prop `data`) lido do Supabase pela rota
 * /lotus-imovel/[codigo]. Visual e comportamento idênticos ao estático.
 *
 * Convenções de porte (mesmas de LotusHome / LotusCondominio):
 *  - style="css literal"  -> style={parseStyle('css literal')}
 *  - style-hover="css"    -> <Hoverable baseStyle={...} hoverStyle={parseStyle('css')}>
 *  - sc-for / sc-if       -> .map() / {cond && ...}
 *  - image-slot           -> <ImageSlot> (gradiente de fundo + <img> quando há src)
 *  - sliders / toggles -> useState (o lightbox é o LightboxFotos)
 *
 * Dados vêm de `data: ImovelRow`. Onde o banco não tem informação, o texto é
 * genérico e honesto (nada de preço/distância/metragem inventados).
 */

import Link from 'next/link';
import React, {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
// De lib/imoveis, só tipos: importar valor de lá traria o client do Supabase
// para o navegador (ver lib/formatar-valor).
import type { ImovelRow, ImovelCard } from '@/lib/imoveis';
import { formatValor } from '@/lib/formatar-valor';
import { galeriaDoImovel, type CondominioDoImovel } from '@/lib/condominio-do-imovel';
import LotusHeader from './LotusHeader';
import LightboxFotos from './LightboxFotos';
import { codigoDestaAba, quemApareceNoCartao, trechoDoCorretor, type PessoaDoCartao } from '@/lib/corretor-do-link';
import { especialistaNoCartaoDoImovel } from '@/lib/especialidades';
import { leadDoPortal, sendLead } from '@/lib/lead';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/**
 * Converte uma string CSS ("a:b;c:d") em objeto React.CSSProperties.
 * camelCase nas propriedades; preserva valores EXATOS (cores, px, gradientes).
 * Split cuidadoso: separa apenas no PRIMEIRO ":" de cada declaração (valores
 * como gradientes e data: URIs contêm ":" internos). -webkit- -> Webkit; --custom mantém.
 */
function parseStyle(css: string): CSSProperties {
  const out: Record<string, string> = {};
  if (!css) return out;
  for (const decl of css.split(';')) {
    const trimmed = decl.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(':');
    if (idx === -1) continue;
    const rawProp = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (!rawProp) continue;
    const prop = rawProp.startsWith('--')
      ? rawProp // custom property: mantém como está
      : rawProp.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
    out[prop] = value;
  }
  return out as CSSProperties;
}

/**
 * Reproduz style-hover do dc-runtime: hoverStyle vira :hover.
 * Aplica hoverStyle (merge sobre baseStyle) no mouseenter e remove no mouseleave.
 */
type HoverableProps<T extends keyof React.JSX.IntrinsicElements> = {
  as?: T;
  baseStyle: CSSProperties;
  hoverStyle: CSSProperties;
  children?: ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, 'style' | 'children'>;

function Hoverable<T extends keyof React.JSX.IntrinsicElements = 'div'>({
  as,
  baseStyle,
  hoverStyle,
  children,
  ...rest
}: HoverableProps<T>) {
  const [hover, setHover] = useState(false);
  // Rota interna (href "/..." não-âncora) vira <Link> do Next: navegação
  // client-side instantânea + prefetch, sem full reload/tela branca.
  const rprops = rest as Record<string, unknown>;
  const href = typeof rprops.href === 'string' ? rprops.href : undefined;
  const isInternal =
    as === 'a' && href?.startsWith('/') && rprops.target !== '_blank';
  const Tag: React.ElementType = isInternal ? Link : (as || 'div');
  const { target: _t, ...linkRest } = rprops;
  const tagProps = isInternal ? linkRest : rest;
  return (
    <Tag
      {...tagProps}
      style={hover ? { ...baseStyle, ...hoverStyle } : baseStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children}
    </Tag>
  );
}

/**
 * image-slot do dc-runtime: bloco com gradiente de fundo (fallback) e, quando há
 * src, a imagem cobrindo (object-fit:cover). Sem src => só o gradiente.
 * Gradiente idêntico ao do estático: linear-gradient(135deg,#1d3a2c,#3f6249).
 */
function ImageSlot({
  src,
  id,
  style,
  alt = '',
  prioridade = false,
  imediata = false,
  sizes = '100vw',
  larguras,
}: {
  src?: string;
  id?: string;
  style?: CSSProperties;
  alt?: string;
  /** Largura que a imagem ocupa na tela, para o navegador escolher no srcset. */
  sizes?: string;
  /**
   * Larguras do srcset, para foto pequena na tela. Sem isto, a menor é 640:
   * a foto do corretor (56 px) e as miniaturas do mosaico vinham nela.
   */
  larguras?: number[];
  /**
   * Imagem acima da dobra (hero, capa, primeira foto da galeria).
   *
   * Sai do lazy e pede prioridade alta: adiar o que já está na tela
   * atrasaria o LCP em vez de aliviar a página. Só para o que o usuário vê
   * sem rolar — marcar demais anula o ganho.
   */
  prioridade?: boolean;
  /**
   * Também acima da dobra, mas sem disputar prioridade com a capa: as quatro
   * fotos menores do mosaico. Com `loading="lazy"` elas ficavam à mercê do
   * observador de rolagem, e o mosaico abria com a capa carregada e quatro
   * blocos verdes — as URLs respondiam 200, o navegador é que não as pedia.
   *
   * Eager, mas com `fetchPriority="low"`: o React 19 pré-carrega no <head>
   * toda <img> eager que não seja de prioridade baixa, e as quatro miniaturas
   * entravam na fila junto com a capa. Em 4G lento a capa (LCP) esperava por
   * elas; com prioridade baixa o navegador as busca logo depois da capa.
   */
  imediata?: boolean;
}) {
  // Foto que o navegador não conseguiu carregar (404, bloqueio, arquivo
  // corrompido): sai a <img> quebrada e entra um placeholder neutro, com
  // aviso, em vez do gradiente verde da marca — que parecia foto faltando.
  const [falhou, setFalhou] = useState(false);
  const semFoto = !src || falhou;
  return (
    <div
      id={id}
      style={{
        display: 'block',
        background: semFoto
          ? 'linear-gradient(135deg,#ece6da,#d9d1c2)'
          : 'linear-gradient(135deg,#1d3a2c,#3f6249)',
        ...style,
      }}
    >
      {src && !falhou && (
        <img
          {...imagemOtimizada(src, larguras)}
          sizes={sizes}
          alt={alt}
          loading={prioridade || imediata ? 'eager' : 'lazy'}
          fetchPriority={prioridade ? 'high' : imediata ? 'low' : undefined}
          decoding={prioridade ? 'sync' : 'async'}
          onError={() => setFalhou(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      )}
      {falhou && (
        <span
          role="img"
          aria-label={alt ? `${alt} (foto indisponível)` : 'Foto indisponível'}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
            color: '#6b6357',
          }}
        >
          Foto indisponível
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dados / derivações do imóvel                                        */
/* ------------------------------------------------------------------ */

// data-props default do <script data-props="{...whatsapp:{default:'5511926143393'}}">
const WHATSAPP_DEFAULT = '5511926143393';

/** Os dois botões da seção Financiamento levam ao simulador do site. */
const SIMULADOR = '/lotus-simuladores/simulador-de-financiamento';
const BOTAO_DO_SIMULADOR =
  "display:inline-flex;align-items:center;gap:10px;font-family:'Hanken Grotesk',system-ui,sans-serif;font-size:15px;font-weight:600;line-height:1;padding:15px 26px;border-radius:40px;text-decoration:none;";

const FALLBACK_CIDADE = 'Jundiaí e Itupeva';

// Título do imóvel: usa data.titulo; se vazio, monta de tipo + quartos/suítes + bairro.
function buildTitulo(data: ImovelRow): string {
  if (data.titulo?.trim()) return data.titulo.trim();
  const tipo = data.tipo || data.tipo_simplificado || 'Imóvel';
  const q = data.suites || data.quartos;
  const comodo = data.suites ? 'suítes' : 'dormitórios';
  const partes = [tipo];
  if (q) partes.push(`de ${q} ${comodo}`);
  if (data.bairro) partes.push(`em ${data.bairro}`);
  return partes.join(' ');
}

// Local "Bairro · Cidade" (o que existir), para tags/labels curtas.
function localCurto(data: ImovelRow): string {
  const cidade = data.cidade || FALLBACK_CIDADE;
  return data.bairro ? `${data.bairro} · ${cidade}` : cidade;
}

// FAQ genérico adaptado ao bairro/tipo (nada de dados inventados por imóvel).
function buildFaq(data: ImovelRow) {
  const tipoLabel = (data.tipo || data.tipo_simplificado || 'imóvel').toLowerCase();
  // "deste" ou "desta" conforme a tipologia: o template escrevia "deste casa".
  const dest = demonstrativoDe(data.tipo || data.tipo_simplificado);
  const local = data.bairro || data.cidade || 'na região';
  return [
    {
      q: 'O imóvel aceita financiamento?',
      a: `A maioria dos imóveis aceita financiamento bancário. A Lotus acompanha a simulação e a aprovação com você, fale com o especialista para confirmar as condições ${dest} ${tipoLabel}.`,
    },
    {
      q: 'Como agendar uma visita?',
      a: 'É só preencher o formulário ao lado ou chamar no WhatsApp, o especialista combina o melhor horário com você.',
    },
    {
      q: `Por que morar em ${local}?`,
      a: `${data.bairro ? `${data.bairro}` : 'A região'} é procurada por quem busca qualidade de vida perto do dia a dia. O especialista da Lotus conhece a região e ajuda a avaliar se este imóvel faz sentido para o seu momento.`,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

export default function LotusImovel({
  data,
  relacionados,
  condominio,
  captador,
  perfilDoCaptador = null,
  whatsapp = WHATSAPP_DEFAULT,
}: {
  data: ImovelRow;
  relacionados: ImovelCard[];
  /**
   * Fotos do condomínio no fim da galeria e seção "O condomínio <nome>".
   * null = imóvel sem condomínio publicado com fotos.
   */
  condominio: CondominioDoImovel | null;
  /** Quem captou o imóvel, para o cartão sem link de corretor. null = genérico. */
  captador: PessoaDoCartao | null;
  /** Página do captador (/lotus-corretores/<slug>); null = o nome no cartão fica sem link. */
  perfilDoCaptador?: string | null;
  whatsapp?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  /* ---- Valores derivados do imóvel (banco) ---- */
  const titulo = buildTitulo(data);
  const cidade = data.cidade || FALLBACK_CIDADE;
  const bairro = data.bairro || cidade;
  const tipoLabel = data.tipo || data.tipo_simplificado || 'Imóvel';

  // Valor: para locação usa valor_locacao; senão valor_venda. formatValor cobre null/0.
  const isLocacao = (data.finalidade || '').toLowerCase().includes('locac')
    || (data.finalidade || '').toLowerCase().includes('alug');
  const valorPrincipal = isLocacao
    ? (data.valor_locacao ?? data.valor_venda)
    : (data.valor_venda ?? data.valor_locacao);
  const valorFmtStr = formatValor(valorPrincipal ?? null);
  const valorSufixo = isLocacao && valorPrincipal ? '/mês' : '';

  // Custos recorrentes (só entram os que existem).
  const custosRecorrentes: string[] = [];
  if (data.valor_iptu) custosRecorrentes.push(`IPTU ${formatValor(data.valor_iptu)}/ano`);
  custosRecorrentes.push(
    data.valor_condominio ? `condomínio ${formatValor(data.valor_condominio)}/mês` : 'sem condomínio',
  );
  const subValor = custosRecorrentes.join(' · ');

  // Área para o texto/schema: prioriza area_util, cai para area_total ou metragem_m2.
  const areaPrincipal = data.area_util || data.area_total || data.metragem_m2 || null;

  // Stats do imóvel (só entram os campos preenchidos — nada inventado).
  const stats: { value: string; label: string }[] = [];
  if (data.quartos) stats.push({ value: String(data.quartos), label: 'dormitórios' });
  if (data.suites) stats.push({ value: String(data.suites), label: 'suítes' });
  if (data.banheiros) stats.push({ value: String(data.banheiros), label: 'banheiros' });
  if (data.vagas) stats.push({ value: String(data.vagas), label: 'vagas' });
  if (data.area_util) stats.push({ value: String(data.area_util), label: 'm² úteis' });
  // "m² terreno" so em tipologia que tem terreno proprio. Em apartamento o
  // cadastro traz area_total igual a area_util (101/101), entao a pagina
  // exibia "101 m² terreno" para um apartamento de 101 m². O campo continua no
  // banco; muda so a exibicao.
  if (data.area_total && temAreaDeTerreno(data.tipo || data.tipo_simplificado)) {
    stats.push({ value: String(data.area_total), label: 'm² terreno' });
  }

  /* Guia de bairro correspondente, quando existir.
   *
   * O cadastro grava o nível mais específico ("Jardim Ermida II") e o guia fala
   * do nível acima ("Eloy Chaves"), então a ligação passa pelo mapa de
   * pertencimento. Sem guia correspondente o breadcrumb segue para a busca,
   * como antes: melhor um link genérico do que um link quebrado. */
  const guiaBairro = guiaDoBairro(data.bairro, data.cidade);
  const hrefBairro = guiaBairro ? `/lotus-bairro/${guiaBairro.slug}` : '/lotus-busca';
  // A cidade da trilha leva à página com todos os imóveis à venda dela, quando
  // existe (lib/recortes-busca); senão, à busca geral, como antes.
  const paginaCidade = paginaDaCidade(data.cidade);
  const hrefCidade = paginaCidade ? `/lotus-busca/${paginaCidade.slug}` : '/lotus-busca';

  // Descrição: usa a do banco; se vazia, texto genérico curto e honesto.
  const descricao =
    data.descricao?.trim() ||
    `${titulo}. Fale com o especialista da Lotus para conhecer os detalhes, agendar uma visita e tirar suas dúvidas sobre este imóvel em ${bairro}.`;

  // Galeria: as fotos da unidade (capa primeiro) e, depois delas, as do
  // condomínio. Regra em lib/condominio-do-imovel. Sem fotos => slots caem no
  // placeholder do ImageSlot.
  const fotos = galeriaDoImovel(data.fotos, condominio);
  const numFotos = fotos.length;
  const fotoUrl = (i: number): string | undefined => fotos[i]?.url;
  const fotoLegenda = (i: number): string =>
    fotos[i]?.legenda || `${titulo}, foto ${i + 1}`;
  // O botão da seção do condomínio abre a galeria na primeira foto dele.
  const primeiraDoCondominio = fotos.findIndex((f) => f.doCondominio);
  const numFotosCondominio = fotos.filter((f) => f.doCondominio).length;

  // Mosaico: sempre 5 slots (layout idêntico ao estático); slots sem foto ficam
  // no gradiente placeholder. Overlay "+N fotos" só quando há mais que 5.
  const gallerySlots = [0, 1, 2, 3, 4];
  const extraFotos = Math.max(0, numFotos - 5);

  const local = localCurto(data);
  const mapaBase = data.logradouro
    ? juntarEndereco([data.logradouro, data.numero, bairro, cidade, data.estado || 'SP'])
    : `${bairro}, ${cidade}, ${data.estado || 'SP'}`;
  const mapaQuery = encodeURIComponent(mapaBase);

  const faqData = buildFaq(data);

  // state = { formDone, fotoAberta, valor, openFaq }
  const [formDone, setFormDone] = useState(false);
  // Foto da galeria aberta em tela cheia (null = fechada).
  const [fotoAberta, setFotoAberta] = useState<number | null>(null);
  // Calculadora começa no valor de venda do imóvel (dentro dos limites do slider).
  const valorInicial = Math.min(5000000, Math.max(500000, data.valor_venda || 2450000));
  const [valor, setValor] = useState(valorInicial);
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({ nome: '', whats: '', data: '' });

  // O cartão mostra sempre o captador da Dashboard (lib/corretor-do-link). O
  // código de quem mandou o link (?c=) vai só no texto do WhatsApp e no lead,
  // para a Lia creditar quem trouxe o cliente. Lido só aqui, no navegador: ler
  // searchParams no servidor tiraria a página do cache.
  const pessoaDoCartao = quemApareceNoCartao(captador);
  const [codigoDoCorretor, setCodigoDoCorretor] = useState<string | null>(null);
  useEffect(() => {
    setCodigoDoCorretor(codigoDestaAba());
  }, []);

  // fmt(n) do estático
  const fmt = (n: number) => 'R$ ' + Math.round(n).toLocaleString('pt-BR');

  // waLink montado como no renderVals do estático, agora com o imóvel/local reais.
  const waLink =
    'https://wa.me/' +
    String(whatsapp ?? WHATSAPP_DEFAULT) +
    '?text=' +
    encodeURIComponent(
      `Vim pela página do imóvel ${data.codigo_imovel} (${titulo}) e quero agendar uma visita${
        codigoDoCorretor ? trechoDoCorretor(codigoDoCorretor) : ''
      }.`,
    );


  // faqs derivados (open / sign / toggle).
  const faqs = faqData.map((f, idx) => ({
    q: f.q,
    a: f.a,
    open: openFaq === idx,
    sign: openFaq === idx ? '–' : '+',
    toggle: () => setOpenFaq((prev) => (prev === idx ? -1 : idx)),
  }));

  // "Salvar" do cabeçalho: a mesma lista do coração da busca.
  const favoritos = useFavoritos();
  const salvo = favoritos.codigos?.includes(data.codigo_imovel) ?? false;

  // Handlers derivados (mesmos do render context do estático).
  const submitForm = (e: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    sendLead(
      leadDoPortal(
        'imovel',
        {
          name: form.nome,
          phone: form.whats,
          interest: `${data.codigo_imovel} · ${titulo}`,
          // "2026-10-20" do <input type="date"> vira "20/10/2026" para quem atende.
          detalhes: form.data ? [`Visita desejada em ${form.data.split('-').reverse().join('/')}`] : [],
        },
        codigoDoCorretor,
      ),
    );
    setFormDone(true);
  };
  const openLightbox = (idx: number) => {
    if (numFotos === 0) return; // sem fotos: não abre lightbox vazio
    setFotoAberta(Math.min(idx, numFotos - 1));
  };

  const valorFmt = fmt(valor);

  return (
    <div ref={rootRef}>
      {/* HEADER */}
      <LotusHeader
        whatsapp={whatsapp}
        ctaHref={waLink}
        rightSlot={
          <div style={parseStyle('display:flex;align-items:center;gap:14px;')}>
            <button type="button" aria-pressed={salvo} onClick={() => favoritos.alternar(data.codigo_imovel, `${data.codigo_imovel} · ${titulo}`)} style={parseStyle('display:inline-flex;align-items:center;gap:7px;padding:13px 6px;margin:-12px 0;background:none;border:none;color:rgba(247,242,232,.85);font-size:14px;font-weight:500;cursor:pointer;')}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill={salvo ? '#cdab6e' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"></path></svg>
              {salvo ? 'Salvo' : 'Salvar'}
            </button>
            <Hoverable as="a" href={waLink} target="_blank" rel="noopener" baseStyle={parseStyle('display:inline-flex;align-items:center;gap:7px;background:#b18a4a;color:#15241c;font-weight:600;font-size:14px;padding:9px 17px;border-radius:40px;transition:background .2s;')} hoverStyle={parseStyle('background:#cdab6e')}>Falar com um especialista</Hoverable>
          </div>
        }
      />

      {/* BREADCRUMB + MEDIA TABS */}
      <div style={parseStyle('max-width:1280px;margin:0 auto;padding:18px 32px 0;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;')}>
        <div style={parseStyle('font-size:13px;color:#8aa593;')}>
          <Hoverable as="a" href="/lotus-busca" target="_top" baseStyle={parseStyle('color:#3f6249;')} hoverStyle={parseStyle('color:#b18a4a')}>Comprar</Hoverable> › <Link href={hrefCidade} style={parseStyle('color:#3f6249;')}>{cidade}</Link> ›<Link href={hrefBairro} style={parseStyle('color:#3f6249;')}>{bairro}</Link> › <span style={parseStyle('color:#15241c;')}>{tipoLabel}</span>
        </div>
        <div style={parseStyle('display:flex;gap:6px;')}>
          <a href="#galeria" style={parseStyle('font-size:13px;font-weight:600;color:#1d3a2c;background:#ece2cf;padding:7px 14px;border-radius:30px;')}>Fotos</a>
          {(data.tour_virtual || data.link_video) && (
            <Hoverable as="a" href="#tour" baseStyle={parseStyle('font-size:13px;font-weight:600;color:#3f6249;padding:7px 14px;border-radius:30px;')} hoverStyle={parseStyle('background:#ece2cf')}>{data.tour_virtual ? 'Tour 3D' : 'Vídeo'}</Hoverable>
          )}
          {condominio && (
            <Hoverable as="a" href="#condominio" baseStyle={parseStyle('font-size:13px;font-weight:600;color:#3f6249;padding:7px 14px;border-radius:30px;')} hoverStyle={parseStyle('background:#ece2cf')}>Condomínio</Hoverable>
          )}
          <Hoverable as="a" href="#mapa" baseStyle={parseStyle('font-size:13px;font-weight:600;color:#3f6249;padding:7px 14px;border-radius:30px;')} hoverStyle={parseStyle('background:#ece2cf')}>Mapa</Hoverable>
        </div>
      </div>

      {/* GALLERY MOSAIC */}
      <section id="galeria" style={parseStyle('max-width:1280px;margin:16px auto 0;padding:0 32px;')}>
        <div style={parseStyle('position:relative;display:grid;grid-template-columns:2fr 1fr 1fr;grid-template-rows:1fr 1fr;gap:10px;height:clamp(340px,46vw,520px);border-radius:20px;overflow:hidden;')}>
          {gallerySlots.map((slot) => {
            const src = fotoUrl(slot);
            const first = slot === 0;
            const last = slot === 4;
            return (
              <button
                key={slot}
                onClick={() => openLightbox(slot)}
                style={parseStyle(
                  (first ? 'grid-row:span 2;' : '') +
                    'position:relative;border:none;padding:0;cursor:pointer;background:' +
                    (first ? '#1d3a2c' : '#3f6249') + ';',
                )}
              >
                <ImageSlot prioridade={first} imediata={!first} sizes={first ? '(max-width: 900px) 100vw, 60vw' : '(max-width: 900px) 50vw, 20vw'} larguras={first ? undefined : [384, 640, 1080]} id={`imovel-foto-${slot + 1}`} src={src} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={fotoLegenda(slot)} />
                {first && (
                  <>
                    <span style={parseStyle('position:absolute;top:16px;left:16px;background:#b18a4a;color:#15241c;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:6px 12px;border-radius:30px;')}>Lotus Listing</span>
                    <span style={parseStyle('position:absolute;bottom:16px;left:16px;background:rgba(29,58,44,.82);color:#f7f2e8;font-size:12px;font-weight:600;padding:6px 12px;border-radius:30px;')}>Disponível</span>
                  </>
                )}
                {fotos[slot]?.doCondominio && (
                  <span style={parseStyle('position:absolute;top:12px;right:12px;background:rgba(29,58,44,.82);color:#f7f2e8;font-size:11px;font-weight:600;padding:5px 10px;border-radius:30px;')}>Condomínio</span>
                )}
                {last && extraFotos > 0 && (
                  <span style={parseStyle('position:absolute;inset:0;background:rgba(21,36,28,.55);display:flex;align-items:center;justify-content:center;color:#f7f2e8;font-weight:600;font-size:15px;')}>+ {extraFotos} foto{extraFotos > 1 ? 's' : ''}</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* INFO + STICKY PANEL */}
      <section data-pdp-grid="" style={parseStyle('max-width:1280px;margin:0 auto;padding:40px 32px;display:grid;grid-template-columns:1fr 380px;gap:48px;align-items:start;')}>
        {/* LEFT */}
        <div>
          <div style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(34px,4vw,46px);color:#1d3a2c;line-height:1;")}>{valorFmtStr}{valorSufixo}</div>
          <div style={parseStyle('font-size:14px;color:#8aa593;margin-top:8px;')}>{subValor}</div>
          <h1 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:clamp(22px,2.4vw,28px);color:#15241c;margin:18px 0 6px;line-height:1.1;")}>{titulo}</h1>
          <div style={parseStyle('font-size:14.5px;color:#3f6249;')}>{local}{data.codigo_imovel ? ` · cód. ${data.codigo_imovel}` : ''}</div>

          {stats.length > 0 && (
            <div style={parseStyle('display:flex;flex-wrap:wrap;gap:26px;margin:28px 0;padding:22px 0;border-top:1px solid rgba(21,36,28,.1);border-bottom:1px solid rgba(21,36,28,.1);')}>
              {stats.map((s, i2) => (
                <div key={i2}><div style={parseStyle("font-family:'Fraunces',serif;font-size:24px;color:#1d3a2c;")}>{s.value}</div><div style={parseStyle('font-size:12.5px;color:#8aa593;')}>{s.label}</div></div>
              ))}
            </div>
          )}

          <p style={parseStyle('font-size:16px;color:#15241c;font-weight:300;line-height:1.6;margin:28px 0 16px;white-space:pre-line;')}>{descricao}</p>
          <p style={parseStyle('font-size:16px;color:#3f6249;font-weight:300;line-height:1.6;margin:0;')}>Bem localizado em {bairro}, {cidade}. Fale com o especialista da Lotus para conhecer o entorno e o que está disponível agora.</p>
        </div>

        {/* STICKY PANEL */}
        <div data-sticky-panel="" style={parseStyle('position:sticky;top:88px;background:#fff;border-radius:20px;box-shadow:0 24px 60px -34px rgba(21,36,28,.45);overflow:hidden;')}>
          <div style={parseStyle('padding:24px 24px 20px;display:flex;align-items:center;gap:14px;border-bottom:1px solid rgba(21,36,28,.08);')}>
            <div style={parseStyle('width:56px;height:56px;border-radius:50%;background:#1d3a2c;flex-shrink:0;overflow:hidden;position:relative;')}><ImageSlot id="imovel-corretor" src={pessoaDoCartao.foto ?? undefined} sizes="56px" larguras={[128, 256]} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={pessoaDoCartao.nome} /></div>
            <div>
              <div style={parseStyle('font-size:15.5px;font-weight:600;color:#15241c;')}>
                {/* Só o captador tem página; o genérico chega aqui com perfilDoCaptador null. */}
                {perfilDoCaptador ? (
                  <Hoverable as="a" href={perfilDoCaptador} baseStyle={parseStyle('color:inherit;text-decoration:none;')} hoverStyle={parseStyle('text-decoration:underline')}>{pessoaDoCartao.nome}</Hoverable>
                ) : (
                  pessoaDoCartao.nome
                )}
              </div>
              {/* As especialidades de quem aparece (até 3); sem nenhuma, e no genérico, o bairro. */}
              <div style={parseStyle('font-size:12.5px;color:#3f6249;')}>Especialista em {especialistaNoCartaoDoImovel(pessoaDoCartao.especialidades, bairro)}</div>
              {/* CRECI 000001-F e a nota 5,0 eram placeholders inventados;
                  removidos até haver dado real do corretor responsável. */}
            </div>
          </div>
          <div style={parseStyle('padding:20px 24px 24px;')}>
            <Hoverable as="a" href="#agendar" baseStyle={parseStyle('display:block;text-align:center;background:#b18a4a;color:#15241c;font-weight:600;font-size:15px;padding:14px;border-radius:11px;margin-bottom:10px;transition:background .2s;')} hoverStyle={parseStyle('background:#cdab6e')}>Agendar visita</Hoverable>
            <a href={waLink} target="_blank" rel="noopener" style={parseStyle('display:flex;align-items:center;justify-content:center;gap:8px;background:#25543b;color:#f7f2e8;font-weight:600;font-size:15px;padding:14px;border-radius:11px;margin-bottom:10px;')}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.7-1.2-4.4-3.9-4.6-4.1-.1-.2-1-1.4-1-2.6 0-1.2.6-1.8.9-2.1.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.5l-.3.4c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z"></path></svg>
              Falar no WhatsApp
            </a>
            <div id="agendar" style={parseStyle('margin-top:16px;padding-top:18px;border-top:1px solid rgba(21,36,28,.08);')}>
              {formDone && (
                <>
                  <div style={parseStyle('background:#ece2cf;border-radius:12px;padding:18px;text-align:center;')}><div style={parseStyle("font-family:'Fraunces',serif;font-size:18px;color:#1d3a2c;margin-bottom:5px;")}>Recebido! 🌿</div><p style={parseStyle('font-size:13px;color:#3f6249;margin:0;')}>O especialista da Lotus vai te chamar no WhatsApp para combinar o melhor horário.</p></div>
                </>
              )}
              {!formDone && (
                <>
                  <form onSubmit={submitForm} style={parseStyle('display:flex;flex-direction:column;gap:9px;')}>
                    <input type="text" required placeholder="Seu nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} style={parseStyle('border:1px solid rgba(21,36,28,.16);border-radius:9px;padding:11px 13px;font-size:14px;outline:none;')} />
                    <input type="text" required placeholder="WhatsApp" value={form.whats} onChange={(e) => setForm({ ...form, whats: e.target.value })} style={parseStyle('border:1px solid rgba(21,36,28,.16);border-radius:9px;padding:11px 13px;font-size:14px;outline:none;')} />
                    <input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} style={parseStyle('border:1px solid rgba(21,36,28,.16);border-radius:9px;padding:11px 13px;font-size:14px;outline:none;color:#3f6249;')} />
                    <label style={parseStyle('display:flex;gap:8px;align-items:flex-start;font-size:11.5px;color:#3f6249;line-height:1.4;margin:2px 0;cursor:pointer;')}><input type="checkbox" required style={parseStyle('margin-top:2px;flex-shrink:0;')} /><span>Autorizo a Lotus a entrar em contato comigo, conforme a <a href="/lotus-privacidade" target="_blank" rel="noopener" style={parseStyle('color:#b18a4a;text-decoration:underline;')}>Política de Privacidade</a>.</span></label>
                    <button type="submit" style={parseStyle('background:#1d3a2c;color:#f7f2e8;font-weight:600;font-size:14.5px;padding:13px;border:none;border-radius:10px;cursor:pointer;')}>Quero agendar a visita</button>
                    <p style={parseStyle('font-size:11px;color:#8aa593;margin:2px 0 0;line-height:1.4;')}>Você fala com gente que conhece esse imóvel e esse bairro. Ao enviar, concorda com a Política de Privacidade (LGPD).</p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* TOUR 3D / VÍDEO, só quando o imóvel tem tour_virtual ou link_video */}
      {(data.tour_virtual || data.link_video) && (
        <section id="tour" style={parseStyle('background:#15241c;padding:80px 32px;')}>
          <div style={parseStyle('max-width:1080px;margin:0 auto;text-align:center;')}>
            <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#cdab6e;margin-bottom:16px;')}>{data.tour_virtual ? 'Tour 3D · Vídeo' : 'Vídeo'}</div>
            <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(26px,3vw,38px);color:#f7f2e8;margin:0 0 30px;")}>Conheça o imóvel sem sair de casa.</h2>
            <a href={data.tour_virtual || data.link_video || '#'} target="_blank" rel="noopener" style={parseStyle('display:block;position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#1d3a2c;')}>
              <ImageSlot id="imovel-tour" src={fotoUrl(0)} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt="Tour 3D / vídeo do imóvel" />
              <div style={parseStyle('position:absolute;inset:0;background:rgba(21,36,28,.35);display:flex;align-items:center;justify-content:center;')}>
                <div style={parseStyle('width:74px;height:74px;border-radius:50%;background:rgba(247,242,232,.92);display:flex;align-items:center;justify-content:center;')}><svg width="26" height="26" viewBox="0 0 24 24" fill="#1d3a2c"><path d="M8 5v14l11-7z"></path></svg></div>
              </div>
            </a>
          </div>
        </section>
      )}

      {/* CONDOMÍNIO, só para imóvel de condomínio publicado e com fotos (regra
          em lib/condominio-do-imovel). As fotos dele estão no fim da galeria do
          topo; aqui ficam o nome, o link e o atalho para elas. */}
      {condominio && (
        <section id="condominio" style={parseStyle('background:#ece2cf;padding:80px 32px;')}>
          <div style={parseStyle('max-width:1280px;margin:0 auto;')}>
            <div style={parseStyle('display:flex;align-items:flex-end;justify-content:space-between;gap:16px 32px;flex-wrap:wrap;margin-bottom:24px;')}>
              <div>
                <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#b18a4a;margin-bottom:14px;')}>Condomínio</div>
                <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(26px,3vw,36px);color:#15241c;margin:0;line-height:1.1;")}>{condominio.titulo}</h2>
              </div>
              <Link href={`/lotus-condominio/${condominio.slug}`} style={parseStyle('display:inline-flex;align-items:center;gap:8px;color:#1d3a2c;font-weight:600;font-size:14.5px;border-bottom:1.5px solid #b18a4a;padding-bottom:3px;')}>Ver o condomínio <span>→</span></Link>
            </div>
            {numFotosCondominio > 0 && (
              <button type="button" onClick={() => openLightbox(primeiraDoCondominio)} style={parseStyle('display:inline-flex;align-items:center;gap:8px;background:#1d3a2c;color:#f7f2e8;font-weight:600;font-size:14.5px;padding:12px 20px;border:none;border-radius:30px;cursor:pointer;')}>
                {numFotosCondominio > 1 ? `Ver as ${numFotosCondominio} fotos do condomínio` : 'Ver a foto do condomínio'}
              </button>
            )}
          </div>
        </section>
      )}

      {/* LOCALIZAÇÃO + BAIRRO */}
      <section id="mapa" style={parseStyle('background:#1d3a2c;padding:80px 32px;')}>
        <div style={parseStyle('max-width:1280px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:stretch;')}>
          <div style={parseStyle('position:relative;border-radius:18px;overflow:hidden;min-height:360px;background:#e7e4d7;')}><MapaEmbed title={`Mapa de ${bairro}, ${cidade}`} src={`https://www.google.com/maps?q=${mapaQuery}&z=14&output=embed`} /></div>
          <div>
            <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#cdab6e;margin-bottom:14px;')}>No bairro</div>
            <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(24px,2.6vw,32px);color:#f7f2e8;margin:0 0 22px;")}>Bem localizado em {bairro}.</h2>
            <p style={parseStyle('font-size:15.5px;color:rgba(247,242,232,.82);font-weight:300;line-height:1.65;margin:0 0 26px;max-width:480px;')}>{data.bairro ? `${data.bairro}, em ${cidade},` : cidade} reúne comércio, escolas e serviços do dia a dia por perto. O especialista da Lotus conhece a região e ajuda você a avaliar a localização deste imóvel.</p>
            {/* Com guia do bairro, o link vai para ele, com o nome do bairro no texto (como na página do condomínio). Sem guia, para o índice de bairros. */}
            <Link href={guiaBairro ? `/lotus-bairro/${guiaBairro.slug}` : '/lotus-bairro'} style={parseStyle('display:inline-flex;align-items:center;gap:8px;color:#cdab6e;font-weight:600;font-size:14.5px;border-bottom:1.5px solid #b18a4a;padding-bottom:3px;')}>{guiaBairro ? `Conhecer o bairro ${guiaBairro.nome}` : `Conhecer a região de ${cidade}`} <span>→</span></Link>
          </div>
        </div>
      </section>

      {/* FINANCIAMENTO */}
      {/* Aqui havia uma calculadora de parcela pela Tabela Price, removida a
          pedido da Lotus: a taxa era chute, FGTS e subsídio não entravam, e o
          número exato na tela virava expectativa quebrada no atendimento.
          De 13/11/2026 (decisão D094) a 10/12/2026 os botões levavam aos
          simuladores dos bancos (/lotus-simuladores) e à LIA. Desde 10/12/2026,
          a pedido da Lotus, os dois levam ao simulador do site, que mostra a
          fonte e a data de cada regra e tem os links dos bancos. */}
      <section style={parseStyle('background:#f7f2e8;padding:90px 32px;')}>
        <div style={parseStyle('max-width:820px;margin:0 auto;text-align:center;')}>
          <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#b18a4a;margin-bottom:16px;')}>Financiamento</div>
          <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(28px,3.4vw,42px);color:#15241c;margin:0 0 16px;")}>Simule o seu financiamento</h2>
          <p style={parseStyle('font-size:16px;color:#3f6249;font-weight:300;line-height:1.6;margin:0 0 28px;')}>
            Em 3 passos, veja o valor de imóvel que cabe na sua renda, quanto o FGTS ajuda na entrada e a primeira parcela, com as regras do Minha Casa, Minha Vida e as taxas da Caixa. É uma prévia gratuita e sem compromisso; para ter os valores certos e com validade, fale com um corretor da Lotus.
          </p>
          <div style={parseStyle('display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center;')}>
            <Link href={SIMULADOR} style={parseStyle(BOTAO_DO_SIMULADOR + 'background:#b18a4a;color:#15241c;')}>
              Simular meu financiamento <span aria-hidden="true">→</span>
            </Link>
            <Link href={SIMULADOR} style={parseStyle(BOTAO_DO_SIMULADOR + 'background:#1d3a2c;color:#f7f2e8;')}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <path d="M8 6h8M8 10h8M8 14h4" />
              </svg>
              Faça uma simulação sem custos
            </Link>
          </div>
        </div>
      </section>

      {/* SIMILARES */}
      {relacionados.length > 0 && (
        <section style={parseStyle('background:#ece2cf;padding:80px 32px;')}>
          <div style={parseStyle('max-width:1280px;margin:0 auto;')}>
            <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(26px,3vw,36px);color:#15241c;margin:0 0 32px;")}>Imóveis parecidos em {cidade}</h2>
            <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:22px;')}>
              {relacionados.map((s) => (
                <Hoverable key={s.codigo} as="a" href={`/lotus-imovel/${s.codigo}`} baseStyle={parseStyle('display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 16px 40px -30px rgba(21,36,28,.34);transition:transform .3s ease;')} hoverStyle={parseStyle('transform:translateY(-4px)')}>
                  <div style={parseStyle('position:relative;aspect-ratio:4/3;background:#1d3a2c;')}><ImageSlot id={`sim-${s.codigo}`} src={s.capa ?? undefined} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={s.titulo ?? 'Imóvel'} /></div>
                  <div style={parseStyle('padding:18px;')}>
                    <div style={parseStyle("font-family:'Fraunces',serif;font-size:19px;color:#1d3a2c;")}>{formatValor(s.valor)}</div>
                    <div style={parseStyle('font-size:13px;font-weight:600;color:#15241c;margin-top:6px;')}>{s.titulo ?? 'Imóvel disponível'}</div>
                    <div style={parseStyle('font-size:12.5px;color:#3f6249;margin-top:3px;')}>{s.bairro ? `${s.bairro}, ${s.cidade ?? ''}` : (s.cidade ?? '')}</div>
                  </div>
                </Hoverable>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GEO / FAQ */}
      <section style={parseStyle('background:#f7f2e8;padding:90px 32px;')}>
        <div style={parseStyle('max-width:980px;margin:0 auto;display:grid;grid-template-columns:1fr 1.1fr;gap:48px;align-items:start;')}>
          <div>
            <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#b18a4a;margin-bottom:16px;')}>Resumo</div>
            <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(24px,2.8vw,34px);color:#15241c;margin:0 0 20px;line-height:1.1;")}>Este imóvel, em uma resposta.</h2>
            <div style={parseStyle('background:#1d3a2c;border-radius:16px;padding:24px;')}>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#cdab6e;margin-bottom:10px;')}>Em resumo</div>
              <p style={parseStyle('font-size:15px;color:rgba(247,242,232,.85);font-weight:300;line-height:1.6;margin:0;')}>{tipoLabel}{areaPrincipal ? ` de ${areaPrincipal} m²` : ''} em {bairro}, {cidade}{valorPrincipal ? ` por ${valorFmtStr}${valorSufixo}` : ''}{data.suites ? `, ${data.suites} suítes` : (data.quartos ? `, ${data.quartos} dormitórios` : '')}{data.vagas ? `, ${data.vagas} vagas` : ''}. Fale com a Lotus para conhecer os detalhes.</p>
            </div>
          </div>
          <div>
            {faqs.map((f, i2) => (
              <div key={i2} style={parseStyle('border-bottom:1px solid rgba(21,36,28,.12);')}>
                <button onClick={f.toggle} style={parseStyle('width:100%;display:flex;align-items:center;justify-content:space-between;gap:16px;background:none;border:none;cursor:pointer;padding:22px 0;text-align:left;')}>
                  <span style={parseStyle('font-size:16.5px;font-weight:500;color:#15241c;')}>{f.q}</span>
                  <span style={parseStyle('font-size:22px;color:#b18a4a;font-weight:300;')}>{f.sign}</span>
                </button>
                {f.open && (
                  <><p style={parseStyle('font-size:15px;color:#3f6249;font-weight:300;line-height:1.6;margin:0;padding:0 0 22px;')}>{f.a}</p></>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer data-rodape-portal="" style={parseStyle('background:#15241c;padding:80px 32px 40px;position:relative;overflow:hidden;')}>
        <div style={parseStyle("position:absolute;inset:0;opacity:.04;mix-blend-mode:overlay;pointer-events:none;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\");")}></div>
        <div style={parseStyle('max-width:1280px;margin:0 auto;position:relative;')}>
          <div style={parseStyle('display:grid;grid-template-columns:1.6fr 1fr 1fr 1fr;gap:40px;padding-bottom:56px;border-bottom:1px solid rgba(247,242,232,.12);')}>
            <div>
              <div style={parseStyle('display:flex;align-items:center;gap:12px;margin-bottom:20px;')}>
                <img {...logoLotus()} alt="Lotus Brokers" width={800} height={300} loading="lazy" style={{ height: 34, width: 'auto', display: 'block' }} />
              </div>
              <p style={parseStyle("font-family:'Fraunces',serif;font-style:italic;font-weight:300;font-size:19px;color:rgba(247,242,232,.85);line-height:1.35;max-width:300px;margin:0 0 20px;")}>Grandes histórias têm endereço.</p>
              <p style={parseStyle('font-size:13.5px;color:rgba(247,242,232,.55);line-height:1.6;margin:0;')}>Consultoria imobiliária para compra, venda e investimento em imóveis de médio e alto padrão em Jundiaí, Itupeva e região.</p>
            </div>
            <div>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#cdab6e;margin-bottom:18px;')}>A Lotus</div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:12px;font-size:14.5px;color:rgba(247,242,232,.72);')}>
                <Hoverable as="a" href="/lotus-sobre" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Sobre nós</Hoverable>
                <Hoverable as="a" href="/lotus-corretores" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Corretores</Hoverable>
                <Hoverable as="a" href="/lotus-recrutamento" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Seja um corretor</Hoverable>
                <Hoverable as="a" href={waLink} target="_blank" rel="noopener" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Contato</Hoverable>
              </div>
            </div>
            <div>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#cdab6e;margin-bottom:18px;')}>Serviços</div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:12px;font-size:14.5px;color:rgba(247,242,232,.72);')}>
                <Hoverable as="a" href="/lotus-lancamentos" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Lançamentos</Hoverable>
                <Hoverable as="a" href="/construtoras" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Construtoras</Hoverable>
                <Hoverable as="a" href="/lotus-busca" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Comprar</Hoverable>
                <Hoverable as="a" href="/lotus-simuladores" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Financiamento e bancos</Hoverable>
                <Hoverable as="a" href="/lotus-anunciar" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Anunciar imóvel</Hoverable>
                <Hoverable as="a" href="/lotus-bairro" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Bairros</Hoverable>
                <Hoverable as="a" href="/#blog" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Blog</Hoverable>
              </div>
            </div>
            <div>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#cdab6e;margin-bottom:18px;')}>Políticas</div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:12px;font-size:14.5px;color:rgba(247,242,232,.72);')}>
                <Hoverable as="a" href="/lotus-privacidade" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Privacidade (LGPD)</Hoverable>
                <Hoverable as="a" href="/lotus-termos" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Termos de uso</Hoverable>
                <Hoverable as="a" href="/lotus-cookies" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Cookies</Hoverable>
              </div>
            </div>
          </div>
          <div style={parseStyle('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;padding-top:28px;font-size:13px;color:rgba(247,242,232,.5);')}>
            <div>{footerLegalLine()}</div>
            <div style={parseStyle('display:flex;gap:12px;align-items:center;')}>
              <Hoverable as="a" href="https://www.facebook.com/profile.php?id=61587132887416&locale=pt_BR" target="_blank" rel="noopener" aria-label="Facebook" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.5l.5-3H14V9.5c0-.3.2-.5.5-.5H14z"></path></svg>
              </Hoverable>
              <Hoverable as="a" href="https://www.youtube.com/@LotusBrokersImobili%C3%A1ria" target="_blank" rel="noopener" aria-label="YouTube" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12s0-3-.4-4.3a2.6 2.6 0 0 0-1.8-1.9C18 5.4 12 5.4 12 5.4s-6 0-7.8.4A2.6 2.6 0 0 0 2.4 7.7C2 9 2 12 2 12s0 3 .4 4.3a2.6 2.6 0 0 0 1.8 1.9c1.8.4 7.8.4 7.8.4s6 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.9C22 15 22 12 22 12zm-12 2.6V9.4l5 2.6-5 2.6z"></path></svg>
              </Hoverable>
              <Hoverable as="a" href="https://www.instagram.com/lotusbrokers_/" target="_blank" rel="noopener" aria-label="Instagram" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"></circle></svg>
              </Hoverable>
              <Hoverable as="a" href="https://www.tiktok.com/@lotusbrokers" target="_blank" rel="noopener" aria-label="TikTok" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M16 3c.3 2.1 1.5 3.6 3.5 3.9v2.6c-1.3.1-2.5-.3-3.5-1v5.8c0 3.3-2.4 5.7-5.5 5.7A5.4 5.4 0 0 1 5 14.7c0-3 2.3-5.3 5.4-5.1v2.7c-.4-.1-.8-.2-1.2-.1-1.3.2-2.1 1.2-2 2.6.1 1.3 1.1 2.1 2.4 2 .1 0 .2 0 .3-.1 1.1-.3 1.6-1.1 1.6-2.4V3H16z"></path></svg>
              </Hoverable>
            </div>
          </div>
        </div>
      </footer>

      {/* MOBILE FIXED BAR */}
      <div data-mobilebar="" style={parseStyle('display:none;position:fixed;left:0;right:0;bottom:0;z-index:70;background:#fff;border-top:1px solid rgba(21,36,28,.12);box-shadow:0 -8px 24px -16px rgba(21,36,28,.4);padding:12px 18px;align-items:center;justify-content:space-between;gap:14px;')}>
        <div><div style={parseStyle("font-family:'Fraunces',serif;font-size:19px;color:#1d3a2c;line-height:1;")}>{valorFmtStr}{valorSufixo}</div><div style={parseStyle('font-size:11px;color:#8aa593;')}>{local}</div></div>
        <div style={parseStyle('display:flex;gap:8px;')}>
          <a href={waLink} target="_blank" rel="noopener" aria-label="WhatsApp" style={parseStyle('width:46px;height:46px;border-radius:11px;background:#25543b;display:flex;align-items:center;justify-content:center;')}><svg width="22" height="22" viewBox="0 0 24 24" fill="#f7f2e8"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Z"></path></svg></a>
          <a href="#agendar" style={parseStyle('background:#b18a4a;color:#15241c;font-weight:600;font-size:14.5px;padding:0 22px;border-radius:11px;display:flex;align-items:center;')}>Agendar visita</a>
        </div>
      </div>

      {/* Galeria em tela cheia: montada só enquanto aberta, uma foto por vez —
          com as do condomínio são até 84 fotos, e montar todas de uma vez fazia
          o navegador baixar todas ao abrir. */}
      {fotoAberta !== null && (
        <LightboxFotos
          fotos={fotos}
          indiceInicial={fotoAberta}
          titulo={titulo}
          onFechar={() => setFotoAberta(null)}
        />
      )}

      {favoritos.elementos}
    </div>
  );
}
