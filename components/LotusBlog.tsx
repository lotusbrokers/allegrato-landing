'use client';
import { footerLegalLine } from '@/lib/site';

/**
 * LotusBlog — porte 1:1 de lotus-blog (mecanismo dc-runtime) para React.
 * Visual e comportamento idênticos ao estático. Dados hard-coded (valores exatos do script).
 *
 * Convenções de porte (idênticas às de LotusHome.tsx):
 *  - style="css literal"  -> style={parseStyle('css literal')}
 *  - style-hover="css"    -> <Hoverable baseStyle={...} hoverStyle={parseStyle('css')}>
 *  - sc-for / sc-if       -> .map() / {cond && ...}
 *  - image-slot           -> <ImageSlot> (gradiente de fundo + <img> quando há src)
 *  - {{ expr }}           -> {expr}
 *
 * Do estado do dc-runtime ({ view, artId, cat, newsDone }) ficaram cat e
 * newsDone. view e artId viraram rota: /lotus-blog/<id> (ver o componente).
 * renderVals() do fonte vira derivações diretas no corpo do componente.
 */

import Link from 'next/link';
import LotusHeader from './LotusHeader';
import ConsentimentoLgpd from './ConsentimentoLgpd';
import React, {
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

/* ------------------------------------------------------------------ */
/* Helpers (idênticos aos de LotusHome.tsx)                            */
/* ------------------------------------------------------------------ */

/** Converte "a:b;c:d" em React.CSSProperties. Split no PRIMEIRO ":" de cada decl;
 *  camelCase; -webkit->Webkit; --custom mantido; preserva gradientes/data: URIs. */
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
      ? rawProp
      : rawProp.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
    out[prop] = value;
  }
  return out as CSSProperties;
}

/** style-hover do dc-runtime: aplica hoverStyle no mouseenter, remove no mouseleave. */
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

/** image-slot do dc-runtime: gradiente de fundo + <img> cobrindo quando há src. */
function ImageSlot({
  src,
  id,
  style,
  alt = '',
  prioridade = false,
  sizes = '(max-width: 700px) 100vw, 400px',
}: {
  src?: string;
  id?: string;
  style?: CSSProperties;
  alt?: string;
  /**
   * Imagem acima da dobra (hero, capa, primeira foto da galeria).
   *
   * Sai do lazy e pede prioridade alta: adiar o que já está na tela
   * atrasaria o LCP em vez de aliviar a página. Só para o que o usuário vê
   * sem rolar — marcar demais anula o ganho.
   */
  prioridade?: boolean;
  /**
   * Quanto da tela a foto ocupa, para o navegador escolher a largura certa do
   * otimizador (lib/imagem-otimizada). O padrão é o dos cards (até ~400px).
   */
  sizes?: string;
}) {
  return (
    <div
      id={id}
      style={{
        display: 'block',
        background: 'linear-gradient(135deg,#1d3a2c,#3f6249)',
        ...style,
      }}
    >
      {src && (
        <img
          {...imagemOtimizada(src)}
          sizes={sizes}
          alt={alt}
          loading={prioridade ? 'eager' : 'lazy'}
          fetchPriority={prioridade ? 'high' : undefined}
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      )}
    </div>
  );
}

const NOISE_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/* ------------------------------------------------------------------ */
/* Dados estáticos (valores EXATOS do script dc-runtime)              */
/* ------------------------------------------------------------------ */

const WHATSAPP_DEFAULT = '5511926143393';

import type { ImagemDoArtigo, PostResumo } from '@/lib/blog-posts';
import type { BlocoPronto, Pedaco } from '@/lib/texto-com-links';
import { imagemOtimizada, logoLotus } from '@/lib/imagem-otimizada';

/* Estilos de chip (strings literais do fonte). */
const chipOn =
  'border:none;border-radius:30px;padding:10px 18px;font-size:13.5px;font-weight:600;cursor:pointer;background:#1d3a2c;color:#f7f2e8;transition:all .2s;';
const chipOff =
  'border:1px solid rgba(21,36,28,.16);border-radius:30px;padding:10px 18px;font-size:13.5px;font-weight:600;cursor:pointer;background:#fff;color:#3f6249;transition:all .2s;';

/* Logo Lotus (reusada no header e footer). */
function LotusMark({ size }: { size: number }) {
  return (
    <img {...logoLotus()} alt="Lotus Brokers" width={800} height={300} loading="lazy" style={{ height: 34, width: 'auto', display: 'block' }} />
  );
}

/* Link dentro do texto do artigo: sublinhado em dourado, para se distinguir do
   texto corrido sem mudar a cor da página. Link para fora abre em outra aba. */
function LinkDoTexto({ href, children }: { href: string; children: React.ReactNode }) {
  const externo = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(externo ? { target: '_blank', rel: 'noopener' } : {})}
      style={parseStyle('color:#1d3a2c;font-weight:500;text-decoration:underline;text-decoration-color:#b18a4a;text-underline-offset:3px;')}
    >
      {children}
    </a>
  );
}

/* Foto no meio do artigo, na largura do texto e na proporção do próprio
   arquivo: width/height reservam o espaço antes de carregar, sem o texto
   pular. Passa pelo otimizador do Next (WebP/AVIF na largura da tela) e só
   carrega perto de aparecer. A coluna tem 756px (820 menos o padding).

   Foto em pé não passa de ALTURA_MAXIMA_DA_FOTO: na largura da coluna, uma
   foto 3:4 ficaria com mais de 1.000px de altura (artigo do Vinhas da
   Invernada, 26/11/2026). A figura inteira estreita e fica no centro, para o
   crédito acompanhar a foto. Foto deitada não muda: a largura que a altura
   permitiria passa da coluna. */
const ALTURA_MAXIMA_DA_FOTO = 600;

function FotoNoTexto({ imagem }: { imagem: ImagemDoArtigo }) {
  const { src, srcSet } = imagemOtimizada(imagem.src, [640, 1080]);
  const larguraMaxima = Math.round((ALTURA_MAXIMA_DA_FOTO * imagem.largura) / imagem.altura);
  return (
    <figure style={{ ...parseStyle('margin:6px auto 28px;'), maxWidth: larguraMaxima }}>
      <img
        src={src}
        srcSet={srcSet}
        sizes="(max-width: 820px) calc(100vw - 64px), 756px"
        alt={imagem.alt}
        width={imagem.largura}
        height={imagem.altura}
        loading="lazy"
        decoding="async"
        style={parseStyle('display:block;width:100%;height:auto;border-radius:16px;background:#1d3a2c;')}
      />
      {imagem.credito && <figcaption style={parseStyle('font-size:12.5px;color:#8aa593;margin-top:8px;')}>Foto: {imagem.credito}</figcaption>}
    </figure>
  );
}

/** Pedaços do texto (lib/texto-com-links) desenhados: texto puro ou link. */
function comLinks(pedacos: Pedaco[]) {
  return pedacos.map((p, i) =>
    typeof p === 'string' ? (
      p
    ) : (
      <LinkDoTexto key={i} href={p.href}>
        {p.texto}
      </LinkDoTexto>
    ),
  );
}

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

/**
 * Desenha as duas telas do blog: o índice (/lotus-blog) e o artigo
 * (/lotus-blog/<id>). Qual delas depende só de `artigo` — a rota do artigo o
 * passa, o índice não.
 *
 * Até 21/09/2026 o artigo abria aqui dentro, trocando a tela por estado, sem
 * mudar o endereço. Para o Google isso era uma página só: nenhum artigo tinha
 * URL própria, título próprio ou descrição própria, e nenhum podia aparecer
 * sozinho numa busca nem ser compartilhado por link. Agora cada artigo é uma
 * página de verdade, e os cartões são links comuns.
 *
 * `posts` chega pronto da rota, ja filtrado por data de publicacao, e só com
 * os dados dos cards (PostResumo). O artigo chega com o corpo já preparado
 * (lib/texto-com-links): os links do texto e as listas de imóveis foram
 * resolvidos no servidor. Até 16/10/2026 este componente importava a lista de
 * artigos inteira, e cada página do blog levava os textos de todos.
 *
 * O filtro NAO roda aqui dentro de proposito: este e um componente de
 * cliente, e chamar new Date() durante a renderizacao faria o servidor e o
 * navegador calcularem a lista em instantes diferentes. Na virada de um dia
 * agendado isso da divergencia de hidratacao — a pagina do servidor com um
 * artigo a menos que a do cliente. Quem decide a hora e a rota, no servidor.
 *
 * Os dados estruturados (JSON-LD) saíram daqui: eram escritos por um efeito
 * no navegador, então não existiam no HTML que o servidor entrega. Agora cada
 * rota os escreve no servidor.
 */
export default function LotusBlog({
  whatsapp = WHATSAPP_DEFAULT,
  posts = [],
  categorias = [],
  artigo,
  relacionados = [],
}: {
  whatsapp?: string;
  /** Índice: os artigos publicados, só com os dados dos cards. */
  posts?: PostResumo[];
  /** Índice: categorias que têm artigo publicado, na ordem da barra. */
  categorias?: { id: string; label: string }[];
  /** Artigo: os dados do card, o resumo e o corpo já preparado. */
  artigo?: PostResumo & { tldr: string; corpo: BlocoPronto[] };
  /** Artigo: os do "Continue lendo". */
  relacionados?: PostResumo[];
} = {}) {
  const [cat, setCat] = useState<string>('all');
  const [newsDone, setNewsDone] = useState<boolean>(false);

  const rootRef = useRef<HTMLDivElement>(null);

  // waLink — lógica exata do script (sem ?text=).
  const waLink = 'https://wa.me/' + String(whatsapp ?? WHATSAPP_DEFAULT);

  const submitNews = (e: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    setNewsDone(true);
  };

  // Qual das duas telas
  const art = artigo;
  const isIndex = !art;

  const featured = posts[0];
  const rest = featured ? posts.filter((p) => (cat === 'all' ? p.id !== featured.id : p.cat === cat)) : [];
  // A barra mostra só categoria que tem artigo: chip que leva a uma tela vazia
  // o visitante lê como defeito. Categoria nova entra sozinha quando o primeiro
  // artigo dela sai.
  const cats = categorias.map((c) => ({
    label: c.label,
    select: () => setCat(c.id),
    style: cat === c.id ? chipOn : chipOff,
  }));

  const related = relacionados;

  const newsNotDone = !newsDone;

  return (
    <div ref={rootRef}>
      {/* HEADER */}
      <LotusHeader active="blog" whatsapp={whatsapp} />

      {/* ============ ÍNDICE ============ */}
      {isIndex && featured && (
        <div>
          {/* hero */}
          <section style={parseStyle('background:#1d3a2c;position:relative;overflow:hidden;')}>
            <div style={{ ...parseStyle('position:absolute;inset:0;opacity:.05;mix-blend-mode:overlay;pointer-events:none;'), backgroundImage: NOISE_BG }}></div>
            <div style={parseStyle('position:relative;max-width:820px;margin:0 auto;padding:84px 32px;text-align:center;')}>
              {/* "Blog imobiliário de Jundiaí e Itupeva" no H1 desde 13/11/2026
                  (auditoria do site: o H1 não dizia blog nem Jundiaí). Era a
                  linha pequena de cima ("Blog Lotus"), num <div>: mesmo
                  desenho, no padrão do H1 da home. */}
              <h1 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(34px,5vw,60px);line-height:1.03;letter-spacing:-.02em;color:#f7f2e8;margin:0 0 18px;")}>
                <span style={parseStyle("display:block;font-family:'Hanken Grotesk',system-ui,sans-serif;font-size:13px;font-weight:600;line-height:normal;letter-spacing:.22em;text-transform:uppercase;color:#cdab6e;margin-bottom:22px;")}>Blog imobiliário de Jundiaí e Itupeva</span>{' '}
                Nossa cidade, nosso mercado, <em style={parseStyle('font-style:italic;color:#cdab6e;')}>contado por quem vive aqui.</em>
              </h1>
              <p style={parseStyle('font-size:clamp(15px,1.6vw,19px);color:rgba(247,242,232,.82);font-weight:300;line-height:1.5;max-width:560px;margin:0 auto;')}>Notícias de Jundiaí e Itupeva, mercado imobiliário sem juridiquês e a vida na região da Serra do Japi.</p>
            </div>
          </section>

          {/* destaque — no celular empilha, pelo [data-destaque-grid] de styles/base.css */}
          <section style={parseStyle('max-width:1200px;margin:0 auto;padding:48px 32px 0;')}>
            <Hoverable
              as="a"
              href={featured.href}
              data-destaque-grid=""
              baseStyle={parseStyle('display:grid;grid-template-columns:1.3fr 1fr;gap:0;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 24px 60px -38px rgba(21,36,28,.5);cursor:pointer;transition:transform .3s ease;')}
              hoverStyle={parseStyle('transform:translateY(-3px)')}
            >
              <div style={parseStyle('position:relative;min-height:320px;background:#1d3a2c;')}>
                <ImageSlot prioridade sizes="(max-width: 900px) 100vw, 650px" id={featured.slot} src={featured.img} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={featured.title} />
                <span style={parseStyle('position:absolute;top:16px;left:16px;background:#b18a4a;color:#15241c;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:6px 12px;border-radius:30px;')}>Destaque</span>
              </div>
              <div style={parseStyle('padding:clamp(28px,3.5vw,44px);display:flex;flex-direction:column;justify-content:center;')}>
                <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#b18a4a;margin-bottom:12px;')}>{featured.cat} · {featured.date} · {featured.read}</div>
                <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:clamp(24px,2.8vw,34px);color:#15241c;line-height:1.1;margin:0 0 14px;")}>{featured.title}</h2>
                <p style={parseStyle('font-size:15.5px;color:#3f6249;font-weight:300;line-height:1.6;margin:0 0 22px;')}>{featured.excerpt}</p>
                <span style={parseStyle('color:#b18a4a;font-weight:600;font-size:15px;')}>Ler artigo →</span>
              </div>
            </Hoverable>
          </section>

          {/* categorias + grid */}
          <section style={parseStyle('max-width:1200px;margin:0 auto;padding:44px 32px 90px;')}>
            <div style={parseStyle('display:flex;flex-wrap:wrap;gap:9px;margin-bottom:32px;')}>
              {cats.map((c, i) => (
                <button key={i} onClick={c.select} style={parseStyle(c.style)}>{c.label}</button>
              ))}
            </div>
            <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px;')}>
              {rest.map((p) => (
                <Hoverable
                  key={p.id}
                  as="a"
                  href={p.href}
                  baseStyle={parseStyle('display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 16px 40px -32px rgba(21,36,28,.34);cursor:pointer;transition:transform .3s ease, box-shadow .3s ease;')}
                  hoverStyle={parseStyle('transform:translateY(-4px);box-shadow:0 28px 56px -34px rgba(21,36,28,.46)')}
                >
                  <div style={parseStyle('position:relative;aspect-ratio:16/10;background:#1d3a2c;')}>
                    <ImageSlot id={p.slot} src={p.img} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={p.title} />
                  </div>
                  <div style={parseStyle('padding:22px;display:flex;flex-direction:column;flex:1;')}>
                    <div style={parseStyle('font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#b18a4a;margin-bottom:10px;')}>{p.cat} · {p.date} · {p.read}</div>
                    <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:21px;color:#15241c;line-height:1.15;margin:0 0 10px;")}>{p.title}</h3>
                    <p style={parseStyle('font-size:14px;color:#3f6249;font-weight:300;line-height:1.55;margin:0 0 16px;')}>{p.excerpt}</p>
                    <span style={parseStyle('margin-top:auto;color:#b18a4a;font-weight:600;font-size:14px;')}>Ler artigo →</span>
                  </div>
                </Hoverable>
              ))}
            </div>
          </section>

          {/* newsletter */}
          <section style={parseStyle('background:#ece2cf;padding:80px 32px;')}>
            <div style={parseStyle('max-width:1000px;margin:0 auto;background:#1d3a2c;border-radius:22px;padding:clamp(32px,4vw,52px);display:grid;grid-template-columns:1.1fr 1fr;gap:40px;align-items:center;position:relative;overflow:hidden;')}>
              <div style={{ ...parseStyle('position:absolute;inset:0;opacity:.05;mix-blend-mode:overlay;pointer-events:none;'), backgroundImage: NOISE_BG }}></div>
              <div style={parseStyle('position:relative;')}>
                <div style={parseStyle('font-size:12.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#cdab6e;margin-bottom:14px;')}>Newsletter Lotus</div>
                <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(24px,3vw,36px);color:#f7f2e8;line-height:1.08;margin:0 0 12px;")}>Receba as notícias da cidade e do mercado.</h2>
                <p style={parseStyle('font-size:15.5px;color:rgba(247,242,232,.78);font-weight:300;line-height:1.55;margin:0;')}>Um e-mail por semana com o que importa em Jundiaí e Itupeva. Sem spam.</p>
              </div>
              <div style={parseStyle('position:relative;')}>
                {newsDone && (
                  <div style={parseStyle('background:rgba(205,171,110,.16);border:1px solid rgba(205,171,110,.4);border-radius:12px;padding:20px;text-align:center;font-size:14.5px;color:#cdab6e;')}>Inscrição confirmada! 🌿 Até o próximo e-mail.</div>
                )}
                {newsNotDone && (
                  <form onSubmit={submitNews} style={parseStyle('display:flex;flex-direction:column;gap:10px;')}>
                    <input type="email" required placeholder="Seu melhor e-mail" style={parseStyle('width:100%;border:1px solid rgba(247,242,232,.25);background:rgba(247,242,232,.07);color:#f7f2e8;font-size:15px;padding:14px;border-radius:11px;outline:none;')} />
                    <ConsentimentoLgpd tom="escuro" />
                    <Hoverable as="button" type="submit" baseStyle={parseStyle('background:#b18a4a;color:#15241c;font-weight:600;font-size:15px;padding:14px;border:none;border-radius:11px;cursor:pointer;transition:background .2s;')} hoverStyle={parseStyle('background:#cdab6e')}>Quero receber</Hoverable>
                    <p style={parseStyle('font-size:11.5px;color:rgba(247,242,232,.55);margin:2px 0 0;line-height:1.4;')}>Um e-mail por semana. Cancele quando quiser.</p>
                  </form>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ============ ARTIGO ============ */}
      {art && (
        <div>
          <div style={parseStyle('max-width:820px;margin:0 auto;padding:18px 32px 0;font-size:13px;color:#8aa593;')}>
            <Hoverable as="a" href="/lotus-blog" baseStyle={parseStyle('color:#3f6249;font-size:13px;')} hoverStyle={parseStyle('color:#b18a4a')}>Blog</Hoverable> › <span style={parseStyle('color:#15241c;')}>{art.title}</span>
          </div>
          <article style={parseStyle('max-width:820px;margin:0 auto;padding:28px 32px 80px;')}>
            <div style={parseStyle('font-size:12.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#b18a4a;margin-bottom:14px;')}>{art.cat} · <time dateTime={art.publicadoEm}>{art.date}</time> · {art.read}</div>
            <h1 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(30px,4.4vw,52px);line-height:1.05;letter-spacing:-.02em;color:#15241c;margin:0 0 20px;")}>{art.title}</h1>
            <div style={parseStyle('display:flex;align-items:center;gap:12px;margin-bottom:30px;')}>
              <div style={parseStyle('width:42px;height:42px;border-radius:50%;background:#1d3a2c;overflow:hidden;position:relative;flex-shrink:0;')}>
                <ImageSlot id="blog-autor" style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt="Autor" />
              </div>
              <div>
                <div style={parseStyle('font-size:14px;font-weight:600;color:#15241c;')}>{art.author}</div>
                <div style={parseStyle('font-size:12.5px;color:#8aa593;')}>{art.role}</div>
              </div>
            </div>
            <div style={parseStyle('position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#1d3a2c;margin-bottom:30px;')}>
              {/* A capa é o LCP do artigo: sem prioridade, o navegador só a pedia
                  depois do resto, e o JPEG cru da capa ocupava quase todo o LCP. */}
              <ImageSlot prioridade sizes="(max-width: 820px) calc(100vw - 64px), 756px" id={art.slot} src={art.img} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={art.title} />
            </div>
            <div style={parseStyle('background:#1d3a2c;border-radius:14px;padding:20px 24px;margin-bottom:34px;')}>
              <div style={parseStyle('font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#cdab6e;margin-bottom:8px;')}>Resumo</div>
              <p style={parseStyle('font-size:15px;color:rgba(247,242,232,.85);font-weight:300;line-height:1.6;margin:0;')}>{art.tldr}</p>
            </div>
            {art.corpo.map((bloco, i) =>
              'paragrafo' in bloco ? (
                <p key={i} style={parseStyle('font-size:17px;color:#3f6249;font-weight:300;line-height:1.75;margin:0 0 22px;')}>{comLinks(bloco.paragrafo)}</p>
              ) : (
                <div key={i}>
                  {bloco.titulo &&
                    (bloco.nivel === 3 ? (
                      <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:20px;color:#15241c;margin:28px 0 12px;")}>{bloco.titulo}</h3>
                    ) : (
                      <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:clamp(22px,2.4vw,28px);color:#15241c;margin:36px 0 16px;")}>{bloco.titulo}</h2>
                    ))}
                  {bloco.imagem && <FotoNoTexto imagem={bloco.imagem} />}
                  {bloco.itens && (
                    <ul style={parseStyle('margin:0 0 22px;padding-left:22px;display:grid;gap:9px;')}>
                      {bloco.itens.map((item, j) => (
                        <li key={j} style={parseStyle('font-size:17px;color:#3f6249;font-weight:300;line-height:1.6;')}>{comLinks(item)}</li>
                      ))}
                    </ul>
                  )}
                  {bloco.links && (
                    <ul style={parseStyle('margin:0 0 22px;padding-left:22px;display:grid;gap:9px;')}>
                      {bloco.links.map((l) => (
                        <li key={l.href} style={parseStyle('font-size:17px;color:#3f6249;font-weight:300;line-height:1.6;')}>
                          <LinkDoTexto href={l.href}>{l.texto}</LinkDoTexto>
                          {l.detalhe ? ` · ${l.detalhe}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                  {/* Lançamentos com a foto da vitrine. <a> comum, como LinkDoTexto: parte das landings é HTML estático de public/. */}
                  {bloco.empreendimentos && (
                    <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px;margin:4px 0 26px;')}>
                      {bloco.empreendimentos.map((e) => (
                        <a key={e.href} href={e.href} style={parseStyle('display:block;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 18px 40px -30px rgba(21,36,28,.45);text-decoration:none;')}>
                          <div style={parseStyle('position:relative;aspect-ratio:4/3;')}>
                            <ImageSlot src={e.img ? imagemOtimizada(e.img, [640]).src : undefined} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={e.nome} />
                          </div>
                          <div style={parseStyle('padding:14px 16px 16px;')}>
                            <div style={parseStyle("font-family:'Fraunces',serif;font-size:18px;color:#15241c;line-height:1.2;")}>{e.nome}</div>
                            {e.detalhe && <div style={parseStyle('font-size:13px;color:#3f6249;margin-top:4px;')}>{e.detalhe}</div>}
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            <div style={parseStyle('margin-top:40px;background:#ece2cf;border-radius:18px;padding:28px 30px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;')}>
              <div style={parseStyle('max-width:440px;')}>
                <div style={parseStyle("font-family:'Fraunces',serif;font-size:20px;color:#15241c;margin-bottom:5px;")}>Quer conversar sobre isso com um especialista?</div>
                <p style={parseStyle('font-size:14px;color:#3f6249;font-weight:300;margin:0;')}>O time da Lotus vive esse mercado todos os dias, chama a gente.</p>
              </div>
              <Hoverable as="a" href={waLink} target="_blank" rel="noopener" baseStyle={parseStyle('background:#1d3a2c;color:#f7f2e8;font-weight:600;font-size:14.5px;padding:13px 26px;border-radius:40px;white-space:nowrap;transition:background .2s;')} hoverStyle={parseStyle('background:#15241c')}>Falar no WhatsApp</Hoverable>
            </div>
          </article>

          {/* relacionados */}
          <section style={parseStyle('background:#ece2cf;padding:70px 32px;')}>
            <div style={parseStyle('max-width:1100px;margin:0 auto;')}>
              <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(22px,2.6vw,30px);color:#15241c;margin:0 0 26px;")}>Continue lendo</h2>
              <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px;')}>
                {related.map((r) => (
                  <Hoverable
                    key={r.id}
                    as="a"
                    href={r.href}
                    baseStyle={parseStyle('display:flex;gap:16px;align-items:center;background:#f7f2e8;border-radius:14px;padding:16px;cursor:pointer;transition:transform .25s ease;')}
                    hoverStyle={parseStyle('transform:translateY(-2px)')}
                  >
                    <div style={parseStyle('width:74px;height:60px;border-radius:10px;background:#1d3a2c;flex-shrink:0;overflow:hidden;position:relative;')}>
                      <ImageSlot id={r.slot} src={r.img} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt="post" />
                    </div>
                    <div>
                      <div style={parseStyle('font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#b18a4a;margin-bottom:4px;')}>{r.cat}</div>
                      <div style={parseStyle("font-family:'Fraunces',serif;font-size:15.5px;color:#15241c;line-height:1.15;")}>{r.title}</div>
                    </div>
                  </Hoverable>
                ))}
              </div>
              <div style={parseStyle('margin-top:30px;text-align:center;')}>
                <Hoverable as="a" href="/lotus-blog" baseStyle={parseStyle('display:inline-block;border:1px solid rgba(21,36,28,.2);color:#1d3a2c;font-weight:600;font-size:14.5px;padding:12px 26px;border-radius:40px;')} hoverStyle={parseStyle('background:#f7f2e8')}>← Ver todos os artigos</Hoverable>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* FOOTER */}
      <footer data-rodape-portal="" style={parseStyle('background:#15241c;padding:72px 32px 36px;position:relative;overflow:hidden;')}>
        <div style={{ ...parseStyle('position:absolute;inset:0;opacity:.04;mix-blend-mode:overlay;pointer-events:none;'), backgroundImage: NOISE_BG }}></div>
        <div style={parseStyle('max-width:1280px;margin:0 auto;position:relative;')}>
          <div style={parseStyle('display:grid;grid-template-columns:1.6fr 1fr 1fr 1fr;gap:40px;padding-bottom:48px;border-bottom:1px solid rgba(247,242,232,.12);')}>
            <div>
              <div style={parseStyle('display:flex;align-items:center;gap:12px;margin-bottom:18px;')}>
                <LotusMark size={28} />
              </div>
              <p style={parseStyle("font-family:'Fraunces',serif;font-style:italic;font-weight:300;font-size:19px;color:rgba(247,242,232,.85);line-height:1.35;max-width:300px;margin:0 0 18px;")}>Grandes histórias têm endereço.</p>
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
                <Link href="/lotus-blog" style={parseStyle('color:#cdab6e;')}>Blog</Link>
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
          <div style={parseStyle('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;padding-top:26px;font-size:13px;color:rgba(247,242,232,.5);')}>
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

      {/* WhatsApp flutuante */}
      <a href={waLink} target="_blank" rel="noopener" aria-label="WhatsApp" style={parseStyle('position:fixed;right:22px;bottom:22px;z-index:75;width:54px;height:54px;border-radius:50%;background:#25543b;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 34px -10px rgba(21,36,28,.6);')}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#f7f2e8"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.7-1.2-4.4-3.9-4.6-4.1-.1-.2-1-1.4-1-2.6 0-1.2.6-1.8.9-2.1.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.5l-.3.4c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z"></path></svg>
      </a>
    </div>
  );
}
