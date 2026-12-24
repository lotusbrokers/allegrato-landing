'use client';

/**
 * Landing do Auten Jundiaí. O CSS vive em app/auten-jundiai/auten-jundiai.css,
 * escopado em .auten-root; as cenas de movimento, em components/cenas.
 *
 * O fio da página é um dia: a fachada anoitece na abertura, o sol anda pelos
 * títulos (HoraDoDia) e a torre acende antes do convite final.
 *
 * O visor de fotos ainda trabalha direto no DOM (um useEffect só), como veio da
 * página estática: abre qualquer foto da galeria e dos interiores em grupo.
 */

import { useEffect, useRef, type AnchorHTMLAttributes, type ReactNode } from 'react';
import '@/components/cenas/fontes-de-espera.css';
import '@/components/cenas/surgir.css';
import { FachadaAcesa, FachadaDaAbertura, FachadaNaMao, type FotoAmpliavel } from '@/components/cenas/AutenFachada';
import AutenMapaDoLazer from '@/components/cenas/AutenMapaDoLazer';
import AutenPlantas from '@/components/cenas/AutenPlantas';
import HoraDoDia from '@/components/cenas/HoraDoDia';
import Pedido, { WHATSAPP, type Empreendimento } from '@/components/cenas/Pedido';
import { waHref } from '@/lib/dc-runtime';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { menosMovimento, revelarAoRolar } from '@/lib/movimento';
import { SITE } from '@/lib/site';

const AUTEN: Empreendimento = { nome: 'Auten Jundiaí', slug: 'auten-jundiai', realizadora: 'Auten Incorporadora' };

const IMG = (n: string) => `/auten-jundiai/${n}`;

/** Foto no tamanho em que aparece. O visor amplia a original, em `data-original`. */
const foto = (n: string, sizes: string) => ({ ...imagemOtimizada(IMG(n)), sizes, 'data-original': IMG(n), loading: 'lazy' as const });

/* Largura que cada foto ocupa: a página tem 1240px, com colunas de 12 partes. */
const TERCO = '(max-width: 640px) 90vw, 33vw';
const METADE = '(max-width: 640px) 90vw, 50vw';
const LARGA = '(max-width: 640px) 90vw, 60vw';
const INTEIRA = '(max-width: 1240px) 92vw, 1160px';

function LinkDoWhatsApp({ mensagem, ...resto }: { mensagem: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={waHref(WHATSAPP, mensagem)} target="_blank" rel="noopener" {...resto} />;
}

export default function AutenJundiai({ outrosLancamentos }: { outrosLancamentos?: ReactNode } = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ampliar = useRef<(fotos: FotoAmpliavel[], indice: number) => void>(() => {});

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cleanups: Array<() => void> = [];

    /* ---------- Header scroll state ---------- */
    const header = root.querySelector<HTMLElement>('#header');
    function onScroll() {
      if (!header) return;
      if (window.scrollY > 40) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    cleanups.push(() => window.removeEventListener('scroll', onScroll));

    cleanups.push(revelarAoRolar(root));

    /* ---------- Lazy YouTube embed ---------- */
    root.querySelectorAll<HTMLElement>('.js-video').forEach((box) => {
      const onClick = () => {
        if (box.classList.contains('playing')) return;
        const id = box.dataset.yt;
        const iframe = document.createElement('iframe');
        iframe.src =
          'https://www.youtube-nocookie.com/embed/' +
          id +
          '?autoplay=1&rel=0&modestbranding=1';
        iframe.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
        );
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('title', 'Vídeo Auten Jundiaí');
        box.appendChild(iframe);
        box.classList.add('playing');
      };
      box.addEventListener('click', onClick);
      cleanups.push(() => box.removeEventListener('click', onClick));
    });

    /* ---------- Lightbox ---------- */
    const lightbox = root.querySelector<HTMLElement>('#lightbox');
    const lightboxImg = root.querySelector<HTMLImageElement>('#lightbox-img');
    const lightboxCap = root.querySelector<HTMLElement>('#lightbox-cap');
    const lightboxCount = root.querySelector<HTMLElement>('#lightbox-count');
    const lbPrev = root.querySelector<HTMLButtonElement>('#lightbox-prev');
    const lbNext = root.querySelector<HTMLButtonElement>('#lightbox-next');
    const lbClose = root.querySelector<HTMLButtonElement>('#lightbox-close');
    let lbItems: FotoAmpliavel[] = [];
    let lbIndex = 0;
    /** Quem abriu o visor: o teclado volta para ele ao fechar. */
    let lbOrigem: Element | null = null;

    /** `lado`: de onde a foto chega ao passar para a próxima (1) ou a anterior (-1). */
    function renderLb(lado = 0) {
      const it = lbItems[lbIndex];
      if (!it) return;
      if (lightboxImg) {
        lightboxImg.src = it.src;
        lightboxImg.alt = it.alt || 'Imagem ampliada do Auten Jundiaí';
        if (lado && !menosMovimento()) {
          lightboxImg.animate(
            [{ opacity: 0, transform: `translateX(${lado * 24}px) scale(1.03)` }, { opacity: 1, transform: 'none' }],
            { duration: 420, easing: 'cubic-bezier(.22,.61,.36,1)' },
          );
        }
      }
      if (lightboxCap) lightboxCap.textContent = it.cap || '';
      const multi = lbItems.length > 1;
      if (lbPrev) lbPrev.hidden = !multi;
      if (lbNext) lbNext.hidden = !multi;
      if (lightboxCount)
        lightboxCount.textContent = multi
          ? lbIndex + 1 + ' / ' + lbItems.length
          : '';
    }
    function openLightboxGroup(items: FotoAmpliavel[], idx?: number) {
      lbItems = items;
      lbIndex = idx || 0;
      renderLb();
      if (lightbox) {
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
      }
      document.body.style.overflow = 'hidden';
      lbOrigem = document.activeElement;
      lbClose?.focus();
    }
    ampliar.current = openLightboxGroup;
    function lbStep(dir: number) {
      if (lbItems.length < 2) return;
      lbIndex = (lbIndex + dir + lbItems.length) % lbItems.length;
      renderLb(dir);
    }
    function closeLightbox() {
      if (lightbox) {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
      }
      document.body.style.overflow = '';
      if (lbOrigem instanceof HTMLElement) lbOrigem.focus({ preventScroll: true });
    }
    if (lbClose) {
      lbClose.addEventListener('click', closeLightbox);
      cleanups.push(() => lbClose.removeEventListener('click', closeLightbox));
    }
    if (lbPrev) {
      const h = (e: Event) => {
        e.stopPropagation();
        lbStep(-1);
      };
      lbPrev.addEventListener('click', h);
      cleanups.push(() => lbPrev.removeEventListener('click', h));
    }
    if (lbNext) {
      const h = (e: Event) => {
        e.stopPropagation();
        lbStep(1);
      };
      lbNext.addEventListener('click', h);
      cleanups.push(() => lbNext.removeEventListener('click', h));
    }
    if (lightbox) {
      const h = (e: Event) => {
        const target = e.target as HTMLElement;
        if (
          target === lightbox ||
          target.classList.contains('lightbox-inner')
        )
          closeLightbox();
      };
      lightbox.addEventListener('click', h);
      cleanups.push(() => lightbox.removeEventListener('click', h));

      // No celular, a foto passa com o dedo.
      let inicioDoToque = 0;
      const aoTocar = (e: TouchEvent) => {
        inicioDoToque = e.changedTouches[0].clientX;
      };
      const aoSoltar = (e: TouchEvent) => {
        const andou = e.changedTouches[0].clientX - inicioDoToque;
        if (Math.abs(andou) > 48) lbStep(andou < 0 ? 1 : -1);
      };
      lightbox.addEventListener('touchstart', aoTocar, { passive: true });
      lightbox.addEventListener('touchend', aoSoltar);
      cleanups.push(() => {
        lightbox.removeEventListener('touchstart', aoTocar);
        lightbox.removeEventListener('touchend', aoSoltar);
      });
    }
    const onKeydown = (e: KeyboardEvent) => {
      if (!lightbox || !lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') lbStep(1);
      else if (e.key === 'ArrowLeft') lbStep(-1);
    };
    document.addEventListener('keydown', onKeydown);
    cleanups.push(() => document.removeEventListener('keydown', onKeydown));
    // Quem usa o Voltar do navegador com a foto aberta sai sem passar pelo closeLightbox.
    cleanups.push(() => {
      document.body.style.overflow = '';
    });

    /* ---------- Tornar imagens da galeria clicáveis ---------- */
    function capFromFigure(fig: Element | null) {
      if (!fig) return '';
      const t = fig.querySelector('.cap .t, .video-cap .t');
      const s = fig.querySelector('.cap .s, .video-cap .s');
      const tt = t ? (t.textContent || '').trim() : '';
      const ss = s ? (s.textContent || '').trim() : '';
      return tt + (ss ? ' · ' + ss : '');
    }
    function buildGroup(selector: string): FotoAmpliavel[] {
      return Array.prototype.map.call(
        root!.querySelectorAll(selector),
        function (box: HTMLElement) {
          const img = box.querySelector('img') as HTMLImageElement;
          return {
            src: img.dataset.original || img.src,
            alt: img.alt,
            cap: capFromFigure(box) || img.alt,
          };
        },
      ) as FotoAmpliavel[];
    }
    (['.lazer-gallery .lz', '.int-grid .int'] as const).forEach(function (sel) {
      const boxes = root.querySelectorAll<HTMLElement>(sel);
      boxes.forEach(function (box, i) {
        const h = () => {
          const group = buildGroup(sel);
          openLightboxGroup(group, i);
        };
        const aoTeclar = (e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          h();
        };
        box.tabIndex = 0;
        box.setAttribute('role', 'button');
        box.setAttribute('aria-label', `Ampliar foto: ${box.querySelector('img')?.alt}`);
        box.addEventListener('click', h);
        box.addEventListener('keydown', aoTeclar);
        cleanups.push(() => {
          box.removeEventListener('click', h);
          box.removeEventListener('keydown', aoTeclar);
        });
      });
    });
    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <div className="auten-root" ref={rootRef}>
      {/* ============ HEADER ============ */}
      <header className="site-header" id="header">
        <a href="#topo" className="brand-lockup" aria-label="Auten Jundiaí, início">
          <img className="logo-white" src={IMG('a006.png')} alt="Auten Jundiaí" />
          <img className="logo-color" src={IMG('a001.png')} alt="Auten Jundiaí" />
        </a>
        <nav className="nav" aria-label="Navegação principal">
          <div className="nav-links">
            <a href="#empreendimento">O empreendimento</a>
            <a href="#video">Vídeo</a>
            <a href="#lazer">Lazer</a>
            <a href="#plantas">Plantas</a>
            <a href="#localizacao">Localização</a>
          </div>
          <a href="#contato" className="btn btn-ghost">Receber material</a>
          <LinkDoWhatsApp
            className="btn btn-wpp"
            mensagem="Olá! Vi a página do Auten Jundiaí e gostaria de mais informações."
          >
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.042zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413z"></path></svg>
            WhatsApp
          </LinkDoWhatsApp>
        </nav>
      </header>

      {/* ============ HERO ============ */}
      <main id="topo">
        <section className="hero" aria-label="Auten Jundiaí">
          <FachadaDaAbertura />
          <div className="wrap">
            <div className="hero-head">
              <div className="hero-loc"><span className="dot"></span><span>Anhangabaú · Jundiaí / SP</span></div>
              <h1>Auten{' '}<br /><em>Jundiaí</em></h1>
              <p className="hero-tag">Um projeto que nasceu para ser um marco na sua vida.</p>
              <div className="hero-cta">
                <a className="btn btn-light" href="#contato">Receber o material completo</a>
                <LinkDoWhatsApp className="btn btn-ghost" mensagem="Olá! Quero conhecer o Auten Jundiaí. Pode me enviar valores e condições?">Falar com um especialista</LinkDoWhatsApp>
              </div>
              <div className="hero-stats">
                <div className="stat"><div className="n">74</div><div className="l">unidades exclusivas</div></div>
                <div className="stat"><div className="n">4</div><div className="l">até 4 suítes e 4 vagas</div></div>
                <div className="stat"><div className="n">+20</div><div className="l">itens de lazer</div></div>
                <div className="stat"><div className="n">128–264</div><div className="l">m² de área privativa</div></div>
              </div>
            </div>
          </div>
          <a href="#empreendimento" className="scroll-cue"><span>Conhecer o projeto</span><span className="bar"></span></a>
        </section>
      </main>

      {/* ============ STRIP ============ */}
      <div className="strip" aria-hidden="true">
        <div className="marquee">
          <span>Fachada assinada por Ronaldo Rezende</span><span>Piscina aquecida com raia de 25 m</span><span>Até 4 vagas cobertas</span><span>Portaria 24h com clausura</span><span>+20 itens de lazer</span><span>Apenas 74 unidades</span>
          <span>Fachada assinada por Ronaldo Rezende</span><span>Piscina aquecida com raia de 25 m</span><span>Até 4 vagas cobertas</span><span>Portaria 24h com clausura</span><span>+20 itens de lazer</span><span>Apenas 74 unidades</span>
        </div>
      </div>

      {/* ============ MATERIAL ============ */}
      <section className="material" id="contato">
        <div className="wrap material-grid">
          <div>
            <h2 className="display">Receba o material completo</h2>
            <p>Book, plantas e condições exclusivas no seu WhatsApp.</p>
          </div>
          <div className="lead-card">
            <Pedido
              id="material"
              empreendimento={AUTEN}
              botao="Quero receber agora"
              interesses={['3 suítes', '4 suítes', 'Penthouse', 'Investimento']}
            />
            <p className="legal">Seus dados estão protegidos.</p>
          </div>
        </div>
      </section>

      {/* ============ SOBRE ============ */}
      <section className="section about" id="empreendimento">
        <div className="wrap about-grid">
          <div className="about-copy" data-surge="">
            <div className="eyebrow-row"><HoraDoDia hora="manha" /><span className="overline">O empreendimento</span></div>
            <h2 className="display">Uma identidade única no horizonte de Jundiaí.</h2>
            <p>Com uma fachada autêntica e moderna, projetada especialmente para este projeto por <strong>Ronaldo Rezende</strong>, o Auten Jundiaí redefine o horizonte da cidade e cria uma identidade única no cenário urbano.</p>
            <p>Todo o empreendimento foi concebido com assinatura nos projetos arquitetônico, de interiores e de paisagismo, uma entrega de alto nível que oferece uma experiência completa de viver bem. Com apenas <strong>74 unidades</strong>, o projeto foi pensado para proporcionar mais privacidade, tranquilidade e valorização do imóvel.</p>
            <div className="signatures">
              <div className="sig"><div className="role">Arquitetura</div><div className="name">Fernando Rivaben &amp; Nivaldo Callegari</div></div>
              <div className="sig"><div className="role">Fachada</div><div className="name">Ronaldo Rezende</div></div>
              <div className="sig"><div className="role">Paisagismo</div><div className="name">Alexandre Furcolin</div></div>
              <div className="sig"><div className="role">Interiores</div><div className="name">Bohrer Arquitetos</div></div>
            </div>
          </div>
          <div className="facade-slot" data-surge="">
            <FachadaNaMao aoAmpliar={(fotos, indice) => ampliar.current(fotos, indice)} />
          </div>
        </div>
      </section>

      {/* ============ VÍDEO ============ */}
      <section className="section video" id="video">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><span className="rule"></span><span className="overline">Tour em vídeo</span></div>
            <h2 className="display" style={{ maxWidth: '20ch' }}>Conheça o Auten Jundiaí por dentro.</h2>
          </div>
          <div className="video-frame js-video" data-yt="PNTlc1Rxq7E" data-surge="">
            <img {...foto('midia/ab6029df9672ba05.webp', INTEIRA)} alt="Vídeo de apresentação do Auten Jundiaí" />
            <div className="scrim"></div>
            <button className="play" aria-label="Reproduzir vídeo">
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"></path></svg>
            </button>
            <div className="video-cap"><div className="t">Apresentação do empreendimento</div><div className="s">Toque para assistir</div></div>
          </div>
        </div>
      </section>

      {/* ============ DIFERENCIAIS ============ */}
      <section className="section diff">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><span className="rule"></span><span className="overline">Por que o Auten</span></div>
            <h2 className="display" style={{ maxWidth: '16ch' }}>Diferenciais que sustentam cada decisão.</h2>
          </div>
          <div className="diff-grid">
            <div className="diff-card" data-surge="">
              <div className="diff-num">01</div>
              <h3>Exclusividade real</h3>
              <p>Apenas 74 unidades em um condomínio fechado vertical, mais privacidade, tranquilidade e valorização do imóvel.</p>
            </div>
            <div className="diff-card" data-surge="">
              <div className="diff-num">02</div>
              <h3>Lazer premium</h3>
              <p>Mais de 20 opções de lazer cuidadosamente projetadas para cada momento do dia, dentro do próprio condomínio.</p>
            </div>
            <div className="diff-card" data-surge="">
              <div className="diff-num">03</div>
              <h3>Fachada assinada</h3>
              <p>Design de fachada autêntico e imponente criado por Ronaldo Rezende, transmitindo status e elegância em cada detalhe.</p>
            </div>
            <div className="diff-card" data-surge="">
              <div className="diff-num">04</div>
              <h3>Segurança 24h</h3>
              <p>Portaria 24 horas com clausura e controle total de acesso, além de fechaduras digitais nas portas dos apartamentos.</p>
            </div>
            <div className="diff-card" data-surge="">
              <div className="diff-num">05</div>
              <h3>Plantas personalizáveis</h3>
              <p>Estrutura convencional que permite personalizar a planta do apartamento de acordo com o seu estilo de vida.</p>
            </div>
            <div className="diff-card" data-surge="">
              <div className="diff-num">06</div>
              <h3>Até 4 vagas</h3>
              <p>Único empreendimento da região nessas metragens com até 4 vagas de garagem, 100% cobertas e demarcadas por apartamento.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ LAZER ============ */}
      <section className="section lazer" id="lazer">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><HoraDoDia hora="tarde" /><span className="overline">Lazer completo</span></div>
            <h2 className="display">Mais de 20 experiências dentro de casa.</h2>
            <p className="lede" style={{ marginTop: '20px' }}>Espaços projetados para cada momento do dia, criando o cenário ideal para o morador aproveitar ao máximo o seu estilo de vida.</p>
          </div>

          <div className="lazer-gallery">
            <figure className="lz lz-a" data-surge="">
              <img {...foto('midia/c4cb307b88447859.webp', LARGA)} alt="Complexo de piscinas aquecidas do Auten Jundiaí com deck de madeira e paisagismo" />
              <figcaption className="cap"><div className="t">Complexo de piscinas</div><div className="s">Piscina adulto aquecida com raia de 25 m</div></figcaption>
            </figure>
            <figure className="lz lz-b" data-surge="">
              <img {...foto('midia/86c72f518816b84d.webp', METADE)} alt="Family Club do Auten Jundiaí com lounge, bar e área de convívio" />
              <figcaption className="cap"><div className="t">Family Club</div><div className="s">Convívio, lounge e bar</div></figcaption>
            </figure>
            <figure className="lz lz-c" data-surge="">
              <img {...foto('midia/f6910e4193f319dc.webp', METADE)} alt="Fire place do Auten Jundiaí com lareira e estar externo" />
              <figcaption className="cap"><div className="t">Fire place</div><div className="s">Estar externo ao ar livre</div></figcaption>
            </figure>
            <figure className="lz lz-d" data-surge="">
              <img {...foto('midia/ce426ea55e7dfd21.webp', LARGA)} alt="Salão de festas do Auten Jundiaí com cozinha independente" />
              <figcaption className="cap"><div className="t">Salão de festas</div><div className="s">Capacidade para 45 pessoas, com cozinha e lavabo</div></figcaption>
            </figure>
            <figure className="lz lz-w4" data-surge="">
              <img {...foto('midia/f0b4953d1d02109e.webp', TERCO)} alt="Espaço wellness com sala de yoga" />
              <figcaption className="cap"><div className="t">Espaço wellness</div><div className="s">Sala de yoga e massagem</div></figcaption>
            </figure>
            <figure className="lz lz-w4" data-surge="">
              <img {...foto('midia/b828e66c14d0e0a9.webp', TERCO)} alt="Academia do Auten Jundiaí equipada" />
              <figcaption className="cap"><div className="t">Fitness</div><div className="s">Equipado e integrado ao paisagismo</div></figcaption>
            </figure>
            <figure className="lz lz-w4" data-surge="">
              <img {...foto('midia/3720267e4d873f4e.webp', TERCO)} alt="Coworking do Auten Jundiaí" />
              <figcaption className="cap"><div className="t">Coworking</div><div className="s">Ambiente para home office</div></figcaption>
            </figure>
            <figure className="lz lz-w6" data-surge="">
              <img {...foto('midia/abd73f6819e11790.webp', METADE)} alt="Praça central com espelho d'água e pergolado" />
              <figcaption className="cap"><div className="t">Praça central</div><div className="s">Espelho d&apos;água e paisagismo assinado</div></figcaption>
            </figure>
            <figure className="lz lz-w6" data-surge="">
              <img {...foto('midia/9937fb7f4fc1149f.webp', METADE)} alt="Quadra recreativa do Auten Jundiaí" />
              <figcaption className="cap"><div className="t">Quadra recreativa</div><div className="s">Esporte e lazer ao ar livre</div></figcaption>
            </figure>
            <figure className="lz lz-w4" data-surge="">
              <img {...foto('midia/0ff940204a25c3f1.webp', TERCO)} alt="Playground do Auten Jundiaí" />
              <figcaption className="cap"><div className="t">Playground</div><div className="s">Diversão para as crianças</div></figcaption>
            </figure>
            <figure className="lz lz-w4" data-surge="">
              <img {...foto('a004.jpg', TERCO)} alt="Sala de jogos do Auten Jundiaí" />
              <figcaption className="cap"><div className="t">Sala de jogos</div><div className="s">Bilhar, games e convívio</div></figcaption>
            </figure>
            <figure className="lz lz-w4" data-surge="">
              <img {...foto('midia/4a3cd9136441b6ae.webp', TERCO)} alt="Pet care do Auten Jundiaí" />
              <figcaption className="cap"><div className="t">Pet care</div><div className="s">Cuidado e banho para os pets</div></figcaption>
            </figure>
          </div>

          <ul className="amen-list" aria-label="Itens de lazer">
            <li>Family Club</li>
            <li>Salão de festas</li>
            <li>Espaço gourmet</li>
            <li>Espaço wellness</li>
            <li>Fitness</li>
            <li>Fitness outdoor</li>
            <li>Fire place</li>
            <li>Coworking</li>
            <li>Sala de jogos</li>
            <li>Quadra recreativa</li>
            <li>Playground</li>
            <li>Brinquedoteca</li>
            <li>Pet care</li>
            <li>Pet place</li>
            <li>Bike care</li>
            <li>Espaço delivery</li>
            <li>Redário</li>
            <li>Piscina adulto aquecida</li>
            <li>Piscina infantil aquecida</li>
            <li>Solário</li>
            <li>Praça central</li>
            <li>Praça teen</li>
            <li>Espaço para minimercado 24h</li>
            <li>Lobby &amp; living externo</li>
          </ul>
        </div>
      </section>

      {/* ============ IMPLANTAÇÃO ============ */}
      <section className="section implant">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><span className="rule"></span><span className="overline">Implantação · Pavimento térreo</span></div>
            <h2 className="display" style={{ maxWidth: '18ch' }}>Cada espaço pensado para o seu dia a dia.</h2>
          </div>
          <div className="implant-mapa" data-surge="">
            <AutenMapaDoLazer />
          </div>
          <p className="implant-resto">Também no térreo: vaga rápida para desembarque, portaria, espaço delivery, varanda gourmet, espaço gourmet, lobby, conveniência, brinquedoteca, piscina infantil, solário, espelho d&apos;água, redário, praça teen, pet place e fitness outdoor.</p>
        </div>
      </section>

      {/* ============ INTERIORES ============ */}
      <section className="section interiors" id="interiores">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><HoraDoDia hora="poente" /><span className="overline">Por dentro</span></div>
            <h2 className="display" style={{ maxWidth: '18ch' }}>Ambientes integrados, luz natural e alto padrão.</h2>
            <p className="lede" style={{ marginTop: '20px' }}>Plantas modernas com ambientes integrados, varanda gourmet com churrasqueira e acabamentos escolhidos com rigor, do mármore das suítes ao porcelanato 90×90.</p>
          </div>
          <div className="int-grid">
            <figure className="int int-wide" data-surge="">
              <img {...foto('midia/6c6573c2faeb8e00.webp', LARGA)} alt="Living ampliado e integrado de apartamento do Auten Jundiaí" />
              <div className="ovl"></div>
              <figcaption className="cap"><div className="t">Living ampliado</div><div className="s">Ambientes integrados com iluminação natural</div></figcaption>
            </figure>
            <figure className="int int-tall" data-surge="">
              <img {...foto('midia/7d7c11da272d153d.webp', METADE)} alt="Suíte master com closet do Auten Jundiaí" />
              <div className="ovl"></div>
              <figcaption className="cap"><div className="t">Suíte master</div><div className="s">Closet e banheiro com duas cubas</div></figcaption>
            </figure>
            <figure className="int int-half" data-surge="">
              <img {...foto('midia/f81e5dab3717cb3f.webp', METADE)} alt="Cozinha de apartamento do Auten Jundiaí" />
              <div className="ovl"></div>
              <figcaption className="cap"><div className="t">Cozinha</div><div className="s">Infraestrutura para lava-louças e ar-condicionado</div></figcaption>
            </figure>
            <figure className="int int-half" data-surge="">
              <img {...foto('midia/f8c9e86834382e21.webp', METADE)} alt="Varanda gourmet com churrasqueira do Auten Jundiaí" />
              <div className="ovl"></div>
              <figcaption className="cap"><div className="t">Varanda gourmet</div><div className="s">Churrasqueira a carvão e bancada de apoio</div></figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ============ PLANTAS ============ */}
      <section className="section tipos" id="plantas">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><span className="rule"></span><span className="overline">Plantas &amp; tipologias</span></div>
            <h2 className="display" style={{ maxWidth: '16ch' }}>Quatro tipologias, infinitas possibilidades.</h2>
          </div>

          <AutenPlantas empreendimento={AUTEN} />
        </div>
      </section>

      {/* ============ LOCALIZAÇÃO ============ */}
      <section className="section local" id="localizacao">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><span className="rule"></span><span className="overline">Localização</span></div>
            <h2 className="display" style={{ maxWidth: '20ch' }}>No coração do Anhangabaú, perto de tudo.</h2>
          </div>
          <figure className="local-aerial" data-surge="">
            <img {...foto('midia/c15639412f5d393f.webp', INTEIRA)} alt="Vista aérea de Jundiaí mostrando a implantação do Auten Jundiaí no bairro Anhangabaú" />
            <figcaption className="tagline"><span className="big">Entre São Paulo e Campinas, no bairro nobre do Anhangabaú.</span></figcaption>
          </figure>
          <div className="local-grid">
            <div className="addr-card" data-surge="">
              <div className="overline">Endereço</div>
              <h3>Rua Ida Luchesi Gomes de Camargo, 177</h3>
              <p className="full">Anhangabaú, Jundiaí / SP</p>
              <p className="hl">Bairro nobre, a 3 minutos da Rua do Retiro, com fácil acesso às principais rodovias que conectam Jundiaí a São Paulo.</p>
              <LinkDoWhatsApp className="btn btn-light" mensagem="Olá! Quero saber mais sobre a localização do Auten Jundiaí.">Falar com um consultor</LinkDoWhatsApp>
            </div>
            <div className="poi-list" data-surge="">
              <div className="poi"><span className="name">Av. Jundiaí</span><span className="time">1<small>min</small></span></div>
              <div className="poi"><span className="name">Hoken Sushi</span><span className="time">2<small>min</small></span></div>
              <div className="poi"><span className="name">Empório Dom Olívio</span><span className="time">3<small>min</small></span></div>
              <div className="poi"><span className="name">Parque do Colégio</span><span className="time">3<small>min</small></span></div>
              <div className="poi"><span className="name">Rua do Retiro</span><span className="time">3<small>min</small></span></div>
              <div className="poi"><span className="name">Av. 9 de Julho</span><span className="time">4<small>min</small></span></div>
              <div className="poi"><span className="name">Red House International School</span><span className="time">4<small>min</small></span></div>
              <div className="poi"><span className="name">Farmácia Drogasil</span><span className="time">4<small>min</small></span></div>
              <div className="poi"><span className="name">Maple Bear</span><span className="time">5<small>min</small></span></div>
              <div className="poi"><span className="name">Shopping Paineiras</span><span className="time">6<small>min</small></span></div>
              <div className="poi"><span className="name">Jundiaí Shopping</span><span className="time">7<small>min</small></span></div>
              <div className="poi"><span className="name">Clube Jundiaiense</span><span className="time">10<small>min</small></span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ CONSTRUTORA ============ */}
      <section className="section builder">
        <div className="wrap builder-grid">
          <div className="builder-copy" data-surge="">
            <div className="eyebrow-row"><span className="rule"></span><span className="overline">Quem constrói</span></div>
            <h2 className="display">Auten Incorporadora &amp; Grupo Cataguá.</h2>
            <p>A Auten faz parte do Grupo Cataguá Soluções Imobiliárias, que desde 1986 atua no mercado da construção civil. Com quase 40 anos de trajetória, é referência em desenvolvimento imobiliário no interior paulista.</p>
            <p>Criada em 2022, a Auten destaca-se ao pensar no alto padrão de ponta a ponta, do método construtivo aos acabamentos, louças e metais, escolhidos com rigor para proporcionar sofisticação e durabilidade.</p>
            <div className="builder-tags">
              <span className="tag">Terrace Serra do Japi · Jundiaí</span>
              <span className="tag">Auten Paulínia · Paulínia</span>
            </div>
          </div>
          <div className="builder-stats" data-surge="">
            <div className="bstat"><div className="n">+40</div><div className="l">anos de mercado</div></div>
            <div className="bstat"><div className="n">+50</div><div className="l">municípios com presença</div></div>
            <div className="bstat"><div className="n">+16 mil</div><div className="l">chaves entregues</div></div>
            <div className="bstat"><div className="n">55 mil</div><div className="l">vidas transformadas</div></div>
          </div>
        </div>
      </section>

      {/* ============ FICHA TÉCNICA ============ */}
      <section className="section ficha" id="ficha">
        <div className="wrap">
          <div data-surge="">
            <div className="eyebrow-row"><span className="rule" style={{ background: 'var(--gold)' }}></span><span className="overline">Ficha técnica</span></div>
            <h2 className="display">Os números do projeto.</h2>
          </div>
          <div className="ficha-grid">
            <div className="ficha-cell" data-surge=""><div className="fl">Endereço</div><div className="fv"><strong>Rua Ida Luchesi Gomes de Camargo, 177</strong><br />Anhangabaú, Jundiaí / SP</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Área do terreno</div><div className="fv"><strong>5.083,50 m²</strong></div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Total de unidades</div><div className="fv"><strong>74 unidades</strong> · 02 penthouses</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Torre 01</div><div className="fv"><strong>Térreo + 12</strong><br />24 residências suspensas · 2 por andar</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Torre 02</div><div className="fv"><strong>Térreo + 13</strong><br />48 residências suspensas · 4 por andar</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Vagas</div><div className="fv"><strong>269 vagas</strong> · 100% cobertas<br />Torre 1: 4/unid. · Torre 2: 3/unid.</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Pé-direito sob laje</div><div className="fv"><strong>2,70 m</strong> · sala e dormitórios</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Elevadores</div><div className="fv">Torre 1: <strong>2 privativos</strong> + serviço<br />Torre 2: 2 sociais + serviço</div></div>
            <div className="ficha-cell" data-surge=""><div className="fl">Tipologias</div><div className="fv"><strong>128,51 · 131,14 · 188,62 · 264,54 m²</strong></div></div>
          </div>
        </div>
      </section>

      {/* ============ CTA FINAL ============ */}
      <section className="section final">
        <FachadaAcesa />
        <div className="wrap">
          <div className="final-copy">
            <HoraDoDia hora="noite" />
            <h2>Seu marco<br />começa <em>aqui</em>.</h2>
            <p>Fale agora com um de nossos especialistas e receba o book completo, plantas e as melhores condições do Auten Jundiaí.</p>
          </div>
          <div className="final-form">
            <Pedido id="final" empreendimento={AUTEN} botao="Quero falar com um especialista" />
            <p className="or" style={{ textAlign: 'center' }}>ou chame direto no <LinkDoWhatsApp style={{ color: 'var(--brand)', fontWeight: 600 }} mensagem="Olá! Quero falar sobre o Auten Jundiaí.">WhatsApp →</LinkDoWhatsApp></p>
          </div>
        </div>
      </section>

      {/* Outros lançamentos: vem pronto da page.tsx (components/OutrosLancamentos). */}
      {outrosLancamentos}

      {/* ============ FOOTER ============ */}
      <footer className="footer">
        <div className="wrap">
          <div className="footer-top">
            <div>
              <div className="brand-lockup" style={{ marginBottom: '18px' }}>
                <img loading="lazy" src={IMG('a006.png')} alt="Auten Jundiaí" style={{ height: '34px', width: 'auto', display: 'block' }} />
              </div>
              <p style={{ maxWidth: '34ch', color: '#b9a892' }}>Residências suspensas de alto padrão no Anhangabaú, Jundiaí/SP. Até 4 suítes, até 4 vagas e mais de 20 itens de lazer.</p>
            </div>
            <div>
              <h4>Navegação</h4>
              <a href="#empreendimento">O empreendimento</a>
              <a href="#lazer">Lazer</a>
              <a href="#plantas">Plantas &amp; tipologias</a>
              <a href="#localizacao">Localização</a>
              <a href="#ficha">Ficha técnica</a>
            </div>
            <div>
              <h4>Atendimento</h4>
              <LinkDoWhatsApp mensagem="Olá! Quero informações sobre o Auten Jundiaí.">WhatsApp de vendas</LinkDoWhatsApp>
              <a href="#contato">Receber material</a>
              <p style={{ marginTop: '14px', color: '#9a8a75' }}><strong style={{ color: '#b9a892' }}>Lotus Brokers</strong><br />{SITE.creciPj}<br />(11) 92614-3393<br />contato@lotusbrokers.com.br</p>
            </div>
          </div>
          <p className="legal">O &quot;Auten Jundiaí&quot; é um empreendimento imobiliário aprovado pela Prefeitura Municipal de Jundiaí/SP, através da Lei nº 9.321 de 2019, pelo Processo de Aprovação SAEPRO 2025/355. Incorporação registrada no 1º Oficial de Registro de Imóveis de Jundiaí/SP, em conformidade com a Lei nº 4.591/64. Todas as imagens deste material são meramente ilustrativas, podendo sofrer alterações durante a compatibilização técnica. A vegetação que compõe o paisagismo é ilustrativa e representa o porte adulto de referência das espécies. O projeto será executado de acordo com o memorial descritivo.</p>
          <div className="copyr">
            <span>© 2026 Auten Incorporadora, Grupo Cataguá Soluções Imobiliárias.</span>
            <span>Material de divulgação · Página desenvolvida por Lotus Brokers.</span>
          </div>
        </div>
      </footer>

      <LinkDoWhatsApp className="float-wpp" mensagem="Olá! Vi a página do Auten Jundiaí e gostaria de mais informações." aria-label="Falar no WhatsApp">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.042zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413z"></path></svg>
      </LinkDoWhatsApp>

      {/* ============ LIGHTBOX ============ */}
      <div className="lightbox" id="lightbox" aria-hidden="true" role="dialog" aria-label="Imagem ampliada">
        <button className="lightbox-close" id="lightbox-close" aria-label="Fechar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
        <button className="lightbox-nav lb-prev" id="lightbox-prev" aria-label="Anterior">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7"></path></svg>
        </button>
        <button className="lightbox-nav lb-next" id="lightbox-next" aria-label="Próxima">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5l7 7-7 7"></path></svg>
        </button>
        <figure className="lightbox-inner">
          <img loading="lazy" id="lightbox-img" alt="Imagem ampliada do Auten Jundiaí" />
          <figcaption id="lightbox-cap"></figcaption>
          <div className="lightbox-count" id="lightbox-count"></div>
        </figure>
      </div>
    </div>
  );
}
