'use client';

/**
 * Landing do Terrace Serra do Japi. O CSS vive em
 * app/terrace-serra-do-japi/terrace-serra-do-japi.css; as cenas de movimento, em
 * components/cenas.
 *
 * O fio da página é a linha da serra: ela fecha a abertura em desenho, traça a
 * panorâmica e reaparece na piscina e no bar, em cima da serra da própria foto.
 *
 * O menu, as abas do lazer, o carrossel e o visor de fotos ainda trabalham direto
 * no DOM (um useEffect só), como vieram da página estática.
 */

import React, { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import '@/components/cenas/fontes-de-espera.css';
import '@/components/cenas/surgir.css';
import Pedido, { type Empreendimento } from '@/components/cenas/Pedido';
import TerracePlantas from '@/components/cenas/TerracePlantas';
import { DivisaDaSerra, HorizonteDaAbertura, LinhaDaSerra, PaisagemDaSerra } from '@/components/cenas/TerraceSerra';
import { BAR, PISCINA } from '@/components/cenas/terrace-contornos';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { contarAoRolar, menosMovimento, revelarAoRolar } from '@/lib/movimento';

const TERRACE: Empreendimento = {
  nome: 'Terrace Serra do Japi',
  slug: 'terrace-serra-do-japi',
  realizadora: 'Auten Incorporadora',
};

const IMG = '/terrace-serra-do-japi';

/** Foto no tamanho em que aparece, baixada só quando chega perto da tela. */
const foto = (arquivo: string, sizes: string) => ({
  ...imagemOtimizada(`${IMG}/${arquivo}`),
  sizes,
  loading: 'lazy' as const,
});

/* Largura de cada foto na página. Nos cartões em pé a foto deitada aparece mais
   larga que o cartão, porque as laterais dela ficam cortadas. */
const RETRATO = '(max-width: 560px) 90vw, (max-width: 1024px) 45vw, 270px';
const CARTAO = '(max-width: 560px) 100vw, (max-width: 1024px) 70vw, 700px';
const METADE = '(max-width: 860px) 90vw, 50vw';
const LARGA = '(max-width: 860px) 90vw, 640px';
const INTEIRA = '(max-width: 1240px) 92vw, 1140px';

/** Minutos de carro até cada lugar. */
const CAMINHOS = [
  { minutos: 1, lugares: 'Oba Hortifruti · Hotel Serra de Jundiaí · Senna Pizzaria' },
  { minutos: 2, lugares: 'Supermercado Covabra · Maple Bear Jundiaí' },
  { minutos: 3, lugares: 'Pq. Comend. Antônio Carbonari · Vila Catá' },
  { minutos: 5, lugares: 'Carrefour Hipermercado · Grecco Cozinha Rústica' },
  { minutos: 6, lugares: 'Jundiaí Shopping · Tênis Clube Jundiaí' },
  { minutos: 9, lugares: 'Clube Jundiaiense · Beco Fino Centro Comercial' },
];
const MAIS_LONGE = Math.max(...CAMINHOS.map((c) => c.minutos));

/** Fecha a grade do lazer com um convite, no lugar de um espaço vazio. */
function ConviteDoLazer() {
  return (
    <a className="amenity-convite" href="#contato">
      <span className="nm">Conheça o Terrace de perto</span>
      <span className="ds">Receba o material completo, as plantas e as condições.</span>
      <span className="btn">Agendar visita</span>
    </a>
  );
}

export default function TerraceSerraDoJapi({ outrosLancamentos }: { outrosLancamentos?: ReactNode } = {}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    /* ---- nav condense ---- */
    const nav = root.querySelector<HTMLElement>('.nav');
    const waFloat = root.querySelector<HTMLElement>('.wa-float');
    function onScroll() {
      const y = window.scrollY || window.pageYOffset;
      if (nav) nav.classList.toggle('scrolled', y > 60);
      if (waFloat) waFloat.classList.toggle('show', y > 600);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---- entradas e números ---- */
    const pararEntradas = revelarAoRolar(root);
    const pararNumeros = contarAoRolar(root);

    /* ---- abas do lazer ---- */
    const tabHandlers: Array<{ tab: Element; fn: () => void }> = [];
    function wireTabs(scope: string) {
      const groups = root!.querySelectorAll(scope);
      groups.forEach(function (group) {
        const tabs = group.querySelectorAll('[data-tab]');
        const panelHost = root!.querySelector(
          group.getAttribute('data-panels') || ''
        );
        tabs.forEach(function (tab) {
          const fn = function () {
            const id = tab.getAttribute('data-tab');
            tabs.forEach(function (t) {
              t.classList.toggle('active', t === tab);
              t.setAttribute('aria-pressed', String(t === tab));
            });
            if (panelHost) {
              panelHost.querySelectorAll('[data-panel]').forEach(function (pnl) {
                pnl.classList.toggle(
                  'active',
                  pnl.getAttribute('data-panel') === id
                );
              });
            }
          };
          tab.addEventListener('click', fn);
          tabHandlers.push({ tab, fn });
        });
      });
    }
    wireTabs('[data-tabs]');

    /* ---- mobile drawer ---- */
    const burger = root.querySelector<HTMLElement>('.nav__burger');
    const drawer = root.querySelector<HTMLElement>('.drawer');
    const drawerCleanups: Array<() => void> = [];
    if (burger && drawer) {
      const openFn = function () {
        drawer.classList.add('open');
      };
      burger.addEventListener('click', openFn);
      drawerCleanups.push(() => burger.removeEventListener('click', openFn));
      const closeEl = drawer.querySelector('.drawer__close');
      if (closeEl) {
        const closeFn = function () {
          drawer.classList.remove('open');
        };
        closeEl.addEventListener('click', closeFn);
        drawerCleanups.push(() =>
          closeEl.removeEventListener('click', closeFn)
        );
      }
      drawer.querySelectorAll('a').forEach(function (a) {
        const fn = function () {
          drawer.classList.remove('open');
        };
        a.addEventListener('click', fn);
        drawerCleanups.push(() => a.removeEventListener('click', fn));
      });
    }

    /* ---- lightbox gallery ---- */
    type LbItem = { el: Element; full: string; name: string; cat: string };
    const lbCleanups: Array<() => void> = [];
    let lb: HTMLDivElement | null = null;
    (function () {
      const galleries = ([] as Element[]).slice.call(
        root!.querySelectorAll('[data-gallery]')
      );
      if (!galleries.length) return;
      lb = document.createElement('div');
      lb.className = 'terrace-visor';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Fotos ampliadas');
      lb.innerHTML =
        '<div class="lightbox__count"></div>' +
        '<button class="lightbox__close" aria-label="Fechar">&times;</button>' +
        '<button class="lightbox__nav prev" aria-label="Anterior"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<button class="lightbox__nav next" aria-label="Próxima"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>' +
        '<div class="lightbox__stage"><img class="lightbox__img" alt=""><div class="lightbox__cap"><div class="nm"></div><div class="ct"></div></div></div>';
      document.body.appendChild(lb);
      const imgEl = lb.querySelector<HTMLImageElement>('.lightbox__img')!;
      const nmEl = lb.querySelector<HTMLElement>('.lightbox__cap .nm')!;
      const ctEl = lb.querySelector<HTMLElement>('.lightbox__cap .ct')!;
      const countEl = lb.querySelector<HTMLElement>('.lightbox__count')!;
      const prevBtn = lb.querySelector<HTMLElement>('.lightbox__nav.prev')!;
      const nextBtn = lb.querySelector<HTMLElement>('.lightbox__nav.next')!;
      const closeBtn = lb.querySelector<HTMLElement>('.lightbox__close')!;
      let current: LbItem[] = [];
      let idx = 0;
      /** Quem abriu o visor: o teclado volta para ele ao fechar. */
      let origem: Element | null = null;

      function show(i: number) {
        idx = (i + current.length) % current.length;
        const it = current[idx];
        imgEl.classList.remove('ready');
        const pre = new Image();
        pre.onload = function () {
          imgEl.src = it.full;
          imgEl.alt = it.name;
          requestAnimationFrame(function () {
            imgEl.classList.add('ready');
          });
        };
        pre.src = it.full;
        if (pre.complete) {
          imgEl.src = it.full;
          imgEl.classList.add('ready');
        }
        nmEl.textContent = it.name;
        ctEl.textContent = it.cat;
        countEl.textContent = idx + 1 + ' / ' + current.length;
        const multi = current.length > 1;
        prevBtn.style.display = multi ? '' : 'none';
        nextBtn.style.display = multi ? '' : 'none';
        countEl.style.display = multi ? '' : 'none';
      }
      /** Com o visor aberto, o Tab e o leitor de tela não alcançam a página atrás dele. */
      function isolar(aberto: boolean) {
        ([] as Element[]).slice.call(document.body.children).forEach(function (el) {
          if (el !== lb) (el as HTMLElement).inert = aberto;
        });
      }
      function open(group: LbItem[], i: number) {
        current = group;
        lb!.classList.add('open');
        document.body.style.overflow = 'hidden';
        show(i);
        origem = document.activeElement;
        closeBtn.focus();
        isolar(true);
      }
      function close() {
        lb!.classList.remove('open');
        document.body.style.overflow = '';
        isolar(false);
        if (origem instanceof HTMLElement) origem.focus({ preventScroll: true });
      }

      galleries.forEach(function (g) {
        const items: LbItem[] = ([] as Element[]).slice
          .call(g.querySelectorAll('[data-lb]'))
          .map(function (el: Element) {
            // data-full veio do HTML estático com caminho relativo (web/renders/...);
            // no Next resolveria contra a rota atual → 404. Prefixa com a base
            // da landing quando não for absoluto.
            const rawFull = el.getAttribute('data-full') || '';
            const full =
              rawFull && !rawFull.startsWith('/') && !/^https?:/.test(rawFull)
                ? '/terrace-serra-do-japi/' + rawFull
                : rawFull;
            return {
              el: el,
              full: full,
              name: el.getAttribute('data-name') || '',
              cat: el.getAttribute('data-cat') || '',
            };
          });
        items.forEach(function (it, i) {
          const fn = function () {
            open(items, i);
          };
          it.el.addEventListener('click', fn);
          lbCleanups.push(() => it.el.removeEventListener('click', fn));
        });
      });
      const closeFn = () => close();
      closeBtn.addEventListener('click', closeFn);
      const prevFn = function () {
        show(idx - 1);
      };
      const nextFn = function () {
        show(idx + 1);
      };
      prevBtn.addEventListener('click', prevFn);
      nextBtn.addEventListener('click', nextFn);
      const lbClickFn = function (e: MouseEvent) {
        const t = e.target as HTMLElement;
        if (t === lb || t.classList.contains('lightbox__stage')) close();
      };
      lb.addEventListener('click', lbClickFn);
      const keyFn = function (e: KeyboardEvent) {
        if (!lb!.classList.contains('open')) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') show(idx - 1);
        else if (e.key === 'ArrowRight') show(idx + 1);
      };
      document.addEventListener('keydown', keyFn);
      let sx = 0;
      const touchStartFn = function (e: TouchEvent) {
        sx = e.touches[0].clientX;
      };
      const touchEndFn = function (e: TouchEvent) {
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 50) show(dx > 0 ? idx - 1 : idx + 1);
      };
      lb.addEventListener('touchstart', touchStartFn, { passive: true });
      lb.addEventListener('touchend', touchEndFn, { passive: true });

      lbCleanups.push(() => document.removeEventListener('keydown', keyFn));
      lbCleanups.push(() => isolar(false));
    })();

    /* ---- interiors carousel (roleta) ---- */
    const roletaCleanups: Array<() => void> = [];
    ([] as Element[]).slice
      .call(root.querySelectorAll('[data-roleta]'))
      .forEach(function (r: Element) {
        const track = r.querySelector<HTMLElement>('.roleta__track')!;
        const prev = r.querySelector<HTMLButtonElement>('.roleta__btn.prev');
        const next = r.querySelector<HTMLButtonElement>('.roleta__btn.next');
        /** `lado`: 1 para a próxima foto, -1 para a anterior. */
        function passar(lado: number) {
          const s = track.querySelector<HTMLElement>('.roleta__slide');
          const passo = s ? s.offsetWidth + 22 : track.clientWidth * 0.8;
          track.scrollBy({ left: lado * passo, behavior: menosMovimento() ? 'instant' : 'smooth' });
        }
        function upd() {
          if (prev) prev.disabled = track.scrollLeft <= 4;
          if (next)
            next.disabled =
              track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
        }
        if (prev) {
          const fn = function () {
            passar(-1);
          };
          prev.addEventListener('click', fn);
          roletaCleanups.push(() => prev.removeEventListener('click', fn));
        }
        if (next) {
          const fn = function () {
            passar(1);
          };
          next.addEventListener('click', fn);
          roletaCleanups.push(() => next.removeEventListener('click', fn));
        }
        track.addEventListener('scroll', upd, { passive: true });
        window.addEventListener('resize', upd);
        roletaCleanups.push(() => track.removeEventListener('scroll', upd));
        roletaCleanups.push(() => window.removeEventListener('resize', upd));
        upd();
      });

    /* ---- year ---- */
    const yr = root.querySelector<HTMLElement>('#year');
    if (yr) yr.textContent = String(new Date().getFullYear());

    /* ---- cleanup ---- */
    return () => {
      window.removeEventListener('scroll', onScroll);
      pararEntradas();
      pararNumeros();
      tabHandlers.forEach(({ tab, fn }) =>
        tab.removeEventListener('click', fn)
      );
      drawerCleanups.forEach((fn) => fn());
      lbCleanups.forEach((fn) => fn());
      if (lb && lb.parentNode) lb.parentNode.removeChild(lb);
      roletaCleanups.forEach((fn) => fn());
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div ref={rootRef} className="terrace">
      {/* ============ NAV ============ */}
      <header className="nav" id="nav">
        <a className="nav__brand" href="#topo" aria-label="Terrace Serra do Japi">
          <img
            className="nav__logo nav__logo--white"
            src={`${IMG}/a010.png`}
            alt="Terrace Serra do Japi"
          />
          <img
            className="nav__logo nav__logo--dark"
            src={`${IMG}/a005.png`}
            alt=""
            aria-hidden="true"
          />
        </a>
        <nav className="nav__links" aria-label="Navegação principal">
          <a href="#localizacao">Localização</a>
          <a href="#empreendimento">Empreendimento</a>
          <a href="#lazer">Lazer</a>
          <a href="#plantas">Plantas</a>
          <a href="#assinaturas">Assinaturas</a>
        </nav>
        <a className="nav__cta" href="#contato">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"></path>
          </svg>
          Fale com um consultor
        </a>
        <button className="nav__burger" aria-label="Abrir menu">
          <span></span>
          <span></span>
          <span></span>
        </button>
      </header>

      <div className="drawer" id="drawer">
        <button className="drawer__close" aria-label="Fechar menu">
          ×
        </button>
        <img
          src={`${IMG}/a010.png`}
          alt="Terrace Serra do Japi"
          style={{ height: '38px', width: 'auto', marginBottom: '30px', alignSelf: 'flex-start' }}
        />
        <a href="#localizacao">Localização</a>
        <a href="#empreendimento">Empreendimento</a>
        <a href="#lazer">Lazer</a>
        <a href="#plantas">Plantas</a>
        <a href="#assinaturas">Assinaturas</a>
        <a href="#contato">Fale com a Lotus</a>
      </div>

      {/* ============ HERO ============ */}
      <section className="hero" id="topo" data-screen-label="Hero">
        <div className="hero__media">
          <img
            {...imagemOtimizada(`${IMG}/midia/27fb567f808f519e.webp`)}
            sizes="(max-width: 960px) 110vw, 100vw"
            fetchPriority="high"
            alt="Perspectiva ilustrada das três torres do Terrace Serra do Japi em Jundiaí"
          />
        </div>
        <div className="hero__scrim"></div>
        <div className="hero__serra">
          <HorizonteDaAbertura />
        </div>
        <div className="hero__inner container">
          <span className="eyebrow hero__eyebrow">
            Jardim das Samambaias · Jundiaí, SP
          </span>
          <h1 className="hero__title">
            Terrace{' '}<span className="ital">Serra do Japi</span>
          </h1>
          <p className="hero__sub">
            Residências suspensas de 157 a 203 m², com vista permanente para a
            Serra do Japi e um padrão de lazer que redefine o morar bem em
            Jundiaí.
          </p>
          <div className="hero__cta-row">
            <a className="btn" href="#contato">
              Quero conhecer
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M5 12h14M13 6l6 6-6 6"></path>
              </svg>
            </a>
            <a className="btn btn-ghost invert" href="#empreendimento">
              Ver o empreendimento
            </a>
          </div>
          <div className="hero__stats">
            <div className="hero__stat">
              <div className="num">
                157–203<small style={{ fontSize: '.4em' }}> m²</small>
              </div>
              <div className="lbl">Residências</div>
            </div>
            <div className="hero__stat">
              <div className="num">3</div>
              <div className="lbl">Torres exclusivas</div>
            </div>
            <div className="hero__stat">
              <div className="num">104</div>
              <div className="lbl">Unidades no total</div>
            </div>
            <div className="hero__stat">
              <div className="num">+25</div>
              <div className="lbl">Itens de lazer</div>
            </div>
          </div>
        </div>
        <div className="hero__scroll">
          <span>Role</span>
          <span className="line"></span>
        </div>
      </section>

      {/* ============ INTRO / SERRA ============ */}
      <section className="pad bg-slate" id="intro">
        <div className="container split intro-texto">
          <div data-surge="">
            <span className="eyebrow">A Serra aos seus pés</span>
            <h2 className="h2">
              Um privilégio
              <br />
              chamado <span className="serif-accent">paisagem</span>
            </h2>
          </div>
          <div data-surge="">
            <p className="lead">
              A Serra do Japi é uma amostra da exuberante Mata Atlântica no
              interior de São Paulo. Sua rica biodiversidade encanta pela
              paisagem deslumbrante, e, daqui, ela é sua todos os dias.
            </p>
            <p>
              Localizada entre Jundiaí, Cabreúva, Pirapora do Bom Jesus e
              Cajamar, está a apenas 60 km da capital. Uma localização
              privilegiada que garante fácil acesso, serviços e infraestrutura,
              sem abrir mão da tranquilidade.
            </p>
          </div>
        </div>
        <PaisagemDaSerra />
      </section>

      {/* ============ LOCALIZAÇÃO ============ */}
      <section className="pad" id="localizacao" data-screen-label="Localização">
        <div className="container">
          <div className="split loc-split">
            <div>
              <span className="eyebrow" data-surge="">Localização</span>
              <h2 className="h2" data-surge="">
                Qualidade de vida
                <br />
                tem nome: <span className="serif-accent">Jundiaí</span>
              </h2>
              <p className="lead" data-surge="">
                Ano após ano, a cidade aparece entre as mais bem colocadas no
                ranking nacional das melhores cidades para se viver,
                conquistando o topo no último ano.
              </p>
              <p data-surge="">
                No bairro Jardim das Samambaias, um dos pontos mais nobres e
                valorizados de Jundiaí, você terá a poucos metros de casa uma
                rede completa de serviços e conveniência de alta qualidade. A 40
                km de Campinas e a 50 km da capital, com fácil acesso pelas
                rodovias Bandeirantes e Anhanguera.
              </p>
            </div>
            <figure className="media-fig" data-surge="">
              <div className="moldura media-wide">
                <img
                  {...foto('midia/2aa027a560c34383.webp', LARGA)}
                  alt="Vista aérea da cidade de Jundiaí, interior de São Paulo"
                />
              </div>
              <figcaption>Jundiaí / SP · Imagem ilustrativa</figcaption>
            </figure>
          </div>

          <div className="loc-grid" data-surge="">
            {CAMINHOS.map(({ minutos, lugares }) => (
              <div className="loc-item" key={minutos}>
                <div className="t">
                  {minutos}
                  <small> min</small>
                </div>
                <div className="n">{lugares}</div>
                <span className="loc-barra" style={{ '--parte': minutos / MAIS_LONGE } as CSSProperties} />
              </div>
            ))}
          </div>

          <div className="address-card" data-surge="">
            <div>
              <div className="a-main">Av. Dr. Adilson Rodrigues, 151</div>
              <div className="a-sub">
                Jardim das Samambaias · Jundiaí / SP
              </div>
            </div>
            <a
              className="btn btn-ghost invert"
              href="https://www.google.com/maps/place/Av.+Dr.+Adilson+Rodrigues,+151+-+Jardim+das+Samambaias,+Jundia%C3%AD+-+SP"
              target="_blank"
              rel="noopener"
            >
              Ver no mapa
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M5 12h14M13 6l6 6-6 6"></path>
              </svg>
            </a>
          </div>
        </div>
      </section>

      {/* ============ EMPREENDIMENTO ============ */}
      <section
        className="pad bg-slate"
        id="empreendimento"
        data-screen-label="Empreendimento"
      >
        <DivisaDaSerra />
        <div className="container">
          <div className="split wide-img">
            <div>
              <span className="eyebrow" data-surge="" style={{ color: '#d7989b' }}>
                O empreendimento
              </span>
              <h2 className="h2" data-surge="">
                Um imponente estilo
                <br />
                de vida merece
                <br />
                <span className="serif-accent" style={{ color: '#d7989b' }}>
                  Terrace Serra do Japi
                </span>
              </h2>
              <p className="lead" data-surge="">
                São 3 modernas e imponentes torres projetadas para enaltecer
                seus momentos mais marcantes. Com uma grande área de
                preservação, o desenho garante que a vista para a Serra do Japi
                seja livre e permanente.
              </p>
              <p data-surge="" style={{ color: 'var(--txt-invert-soft)' }}>
                A estética, aliada à paisagem, oferece formas orgânicas e
                aconchegantes. Pavimento de lazer 7 metros acima do nível da
                rua, entregue equipado e decorado.
              </p>
            </div>
            <div className="emp-media" data-surge="" data-gallery="empreendimento">
              <figure className="media-fig">
                <div
                  className="moldura media-wide"
                  data-lb=""
                  data-full="midia/359a6a8b195db893.webp"
                  data-name="Entrada do Terrace Serra do Japi"
                  data-cat="O empreendimento"
                >
                  <img
                    {...foto('midia/359a6a8b195db893.webp', LARGA)}
                    alt="Perspectiva ilustrada da entrada e portaria do Terrace Serra do Japi"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <figcaption>Perspectiva ilustrada da entrada</figcaption>
              </figure>
              <div className="emp-media-grid">
                <div
                  className="moldura"
                  data-lb=""
                  data-full="midia/27fb567f808f519e.webp"
                  data-name="As três torres"
                  data-cat="O empreendimento"
                >
                  <img
                    {...foto('midia/27fb567f808f519e.webp', CARTAO)}
                    alt="Perspectiva ilustrada das três torres do Terrace Serra do Japi"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div
                  className="moldura"
                  data-lb=""
                  data-full="midia/ebc9c503655fa0ce.webp"
                  data-name="Detalhe da fachada"
                  data-cat="O empreendimento"
                >
                  <img
                    {...foto('midia/ebc9c503655fa0ce.webp', CARTAO)}
                    alt="Perspectiva ilustrada do detalhe da fachada"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="towers">
            <div className="tower-card" data-surge="">
              <div className="ix">Torre 1</div>
              <div className="area">
                157<small> m²</small>
              </div>
              <div className="meta">36 unidades · 2 gardens</div>
            </div>
            <div className="tower-card" data-surge="">
              <div className="ix">Torre 2</div>
              <div className="area">
                203<small> m²</small>
              </div>
              <div className="meta">34 unidades</div>
            </div>
            <div className="tower-card" data-surge="">
              <div className="ix">Torre 3</div>
              <div className="area">
                173<small> m²</small>
              </div>
              <div className="meta">34 unidades</div>
            </div>
          </div>

          <div className="stat-row" style={{ marginTop: '40px' }}>
            <div>
              <div className="num">
                <span data-conta="">104</span>
              </div>
              <div className="lbl">
                Unidades no total · 2 aptos. por andar (17 andares)
              </div>
            </div>
            <div>
              <div className="num">
                <span data-conta="">7.285</span> <span className="u">m²</span>
              </div>
              <div className="lbl">Área do terreno</div>
            </div>
            <div>
              <div className="num">
                3<span className="u"> a </span>4
              </div>
              <div className="lbl">Vagas de garagem por apartamento</div>
            </div>
          </div>

          <h3 className="h3" data-surge="" style={{ marginTop: '84px', color: '#fff' }}>
            Diferenciais do empreendimento
          </h3>
          <div className="diffs" data-surge="">
            <span className="diff-chip">Piscina com raia de 25 m</span>
            <span className="diff-chip">Piscina infantil</span>
            <span className="diff-chip">Deck molhado com solarium</span>
            <span className="diff-chip">SPA (hidromassagem)</span>
            <span className="diff-chip">Sauna</span>
            <span className="diff-chip">Sala de massagem e repouso</span>
            <span className="diff-chip">Espaço fitness</span>
            <span className="diff-chip">Sala de pilates</span>
            <span className="diff-chip">Quadra de beach tennis</span>
            <span className="diff-chip">Quadra recreativa</span>
            <span className="diff-chip">Espaço gourmet</span>
            <span className="diff-chip">Salão de festas</span>
            <span className="diff-chip">Family club</span>
            <span className="diff-chip">Salão de jogos</span>
            <span className="diff-chip">Bar da piscina</span>
            <span className="diff-chip">Churrasqueira</span>
            <span className="diff-chip">Coworking</span>
            <span className="diff-chip">Mercado conveniência</span>
            <span className="diff-chip">Espaço delivery</span>
            <span className="diff-chip">Brinquedoteca</span>
            <span className="diff-chip">Playground</span>
            <span className="diff-chip">Pet activities</span>
            <span className="diff-chip">Bicicletário</span>
            <span className="diff-chip">
              Portaria com clausura e vidro blindado
            </span>
          </div>
        </div>
      </section>

      {/* ============ LAZER ============ */}
      <section className="pad bg-ink" id="lazer" data-screen-label="Lazer">
        <div className="container">
          <div className="shead" data-surge="">
            <span className="eyebrow" style={{ color: '#d7989b' }}>
              Lazer premium
            </span>
            <h2 className="h2">
              Uma experiência de lazer em família projetada para{' '}
              <span className="serif-accent" style={{ color: '#d7989b' }}>
                surpreender
              </span>
            </h2>
            <p className="lead">
              Cada ambiente foi pensado para um momento: cuidar do corpo,
              receber bem, relaxar e viver com a família. Explore por categoria.
            </p>
          </div>

          <div
            className="lazer-tabs" data-surge=""
            data-tabs=""
            data-panels="#lazer-panels"
          >
            <button className="lazer-tab active" data-tab="saude" aria-pressed="true">
              Saúde &amp; bem-estar
            </button>
            <button className="lazer-tab" data-tab="receber" aria-pressed="false">
              Receber &amp; desfrutar
            </button>
            <button className="lazer-tab" data-tab="relaxar" aria-pressed="false">
              Para relaxar
            </button>
            <button className="lazer-tab" data-tab="familia" aria-pressed="false">
              Família &amp; praticidade
            </button>
          </div>

          <div id="lazer-panels">
            {/* Saúde */}
            <div className="lazer-panel active" data-panel="saude">
              <div className="lazer-grid" data-gallery="saude">
                <article
                  className="amenity amenity--serra"
                  data-lb=""
                  data-full="midia/6a4fef628895fa37.webp"
                  data-name="Piscina &amp; Vista para a Serra"
                  data-cat="Saúde &amp; bem-estar"
                >
                  <img
                    {...foto('midia/6a4fef628895fa37.webp', INTEIRA)}
                    alt="Perspectiva ilustrada da piscina com vista para a Serra do Japi"
                  />
                  <LinhaDaSerra contorno={PISCINA} />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Bem-estar</span>
                  <div className="amenity__txt">
                    <div className="nm">Piscina &amp; Vista para a Serra</div>
                    <div className="ds">
                      Climatização a gás e vista permanente para a Serra do Japi.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/e485abf0e3036e95.webp"
                  data-name="Espaço Fitness"
                  data-cat="Saúde &amp; bem-estar"
                >
                  <img
                    {...foto('midia/e485abf0e3036e95.webp', CARTAO)}
                    alt="Perspectiva ilustrada do espaço fitness"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Bem-estar</span>
                  <div className="amenity__txt">
                    <div className="nm">Espaço Fitness</div>
                    <div className="ds">
                      Treine com uma vista extraordinária, conforto e
                      exclusividade.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/2009cb69e2650f37.webp"
                  data-name="Sala de Pilates"
                  data-cat="Saúde &amp; bem-estar"
                >
                  <img
                    {...foto('midia/2009cb69e2650f37.webp', CARTAO)}
                    alt="Perspectiva ilustrada da sala de pilates"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Bem-estar</span>
                  <div className="amenity__txt">
                    <div className="nm">Sala de Pilates</div>
                    <div className="ds">Equilíbrio, saúde e um corpo mais forte.</div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/3b786b1eea8040f1.webp"
                  data-name="Piscina com raia de 25 m"
                  data-cat="Saúde &amp; bem-estar"
                >
                  <img
                    {...foto('midia/3b786b1eea8040f1.webp', CARTAO)}
                    alt="Perspectiva ilustrada da piscina com raia de 25 metros"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Bem-estar</span>
                  <div className="amenity__txt">
                    <div className="nm">Piscina com raia de 25 m</div>
                    <div className="ds">
                      Para nadar com a paisagem da serra ao fundo.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/0c0b82cddbb3d32a.webp"
                  data-name="Quadra de Beach Tennis"
                  data-cat="Saúde &amp; bem-estar"
                >
                  <img
                    {...foto('midia/0c0b82cddbb3d32a.webp', CARTAO)}
                    alt="Perspectiva ilustrada da quadra de beach tennis"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Bem-estar</span>
                  <div className="amenity__txt">
                    <div className="nm">Quadra de Beach Tennis</div>
                    <div className="ds">
                      O esporte e a diversão da praia para a sua casa.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="web/renders/quadra.jpg"
                  data-name="Quadra Recreativa"
                  data-cat="Saúde &amp; bem-estar"
                >
                  <img
                    {...foto('a044.jpg', CARTAO)}
                    alt="Perspectiva ilustrada da quadra recreativa"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Bem-estar</span>
                  <div className="amenity__txt">
                    <div className="nm">Quadra Recreativa</div>
                    <div className="ds">
                      Espaço para a atividade física e brincadeiras.
                    </div>
                  </div>
                </article>
                <ConviteDoLazer />
              </div>
            </div>
            {/* Receber */}
            <div className="lazer-panel" data-panel="receber">
              <div className="lazer-grid" data-gallery="receber">
                <article
                  className="amenity amenity--serra"
                  data-lb=""
                  data-full="midia/6ce82f115402d047.webp"
                  data-name="Bar da Piscina"
                  data-cat="Receber &amp; desfrutar"
                >
                  <img
                    {...foto('midia/6ce82f115402d047.webp', INTEIRA)}
                    alt="Perspectiva ilustrada do bar da piscina"
                  />
                  <LinhaDaSerra contorno={BAR} />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Lazer</span>
                  <div className="amenity__txt">
                    <div className="nm">Bar da Piscina</div>
                    <div className="ds">
                      O lugar ideal para se divertir e curtir a vista.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/4bbe0b9434cc5217.webp"
                  data-name="Espaço Gourmet"
                  data-cat="Receber &amp; desfrutar"
                >
                  <img
                    {...foto('midia/4bbe0b9434cc5217.webp', CARTAO)}
                    alt="Perspectiva ilustrada do espaço gourmet"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Lazer</span>
                  <div className="amenity__txt">
                    <div className="nm">Espaço Gourmet</div>
                    <div className="ds">
                      Para degustar momentos em ótima companhia.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/15a72a1fff9d7ec4.webp"
                  data-name="Salão de Festas"
                  data-cat="Receber &amp; desfrutar"
                >
                  <img
                    {...foto('midia/15a72a1fff9d7ec4.webp', CARTAO)}
                    alt="Perspectiva ilustrada do salão de festas"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Lazer</span>
                  <div className="amenity__txt">
                    <div className="nm">Salão de Festas</div>
                    <div className="ds">Para você celebrar com estilo.</div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/1adcae61c30ea8e3.webp"
                  data-name="Family Club"
                  data-cat="Receber &amp; desfrutar"
                >
                  <img
                    {...foto('midia/1adcae61c30ea8e3.webp', CARTAO)}
                    alt="Perspectiva ilustrada do family club"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Lazer</span>
                  <div className="amenity__txt">
                    <div className="nm">Family Club</div>
                    <div className="ds">
                      Espaço privativo ideal para comemorações informais.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/ac0790526f0af2ff.webp"
                  data-name="Churrasqueira"
                  data-cat="Receber &amp; desfrutar"
                >
                  <img
                    {...foto('midia/ac0790526f0af2ff.webp', CARTAO)}
                    alt="Perspectiva ilustrada da churrasqueira"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Lazer</span>
                  <div className="amenity__txt">
                    <div className="nm">Churrasqueira</div>
                    <div className="ds">
                      Saboreie essa paixão nacional com conforto.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/47c8cf4a05c1e1cd.webp"
                  data-name="Salão de Jogos"
                  data-cat="Receber &amp; desfrutar"
                >
                  <img
                    {...foto('midia/47c8cf4a05c1e1cd.webp', CARTAO)}
                    alt="Perspectiva ilustrada do salão de jogos"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Lazer</span>
                  <div className="amenity__txt">
                    <div className="nm">Salão de Jogos</div>
                    <div className="ds">Aqui a diversão não tem limites.</div>
                  </div>
                </article>
                <ConviteDoLazer />
              </div>
            </div>
            {/* Relaxar */}
            <div className="lazer-panel" data-panel="relaxar">
              <div className="lazer-grid" data-gallery="relaxar">
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/e9acf8b477768722.webp"
                  data-name="Sauna"
                  data-cat="Para relaxar"
                >
                  <img
                    {...foto('midia/e9acf8b477768722.webp', CARTAO)}
                    alt="Perspectiva ilustrada da sauna"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Relaxar</span>
                  <div className="amenity__txt">
                    <div className="nm">Sauna</div>
                    <div className="ds">
                      Renove suas energias e sinta-se revigorado.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/6d02aceb1b95d9e1.webp"
                  data-name="Salão de Massagem e Repouso"
                  data-cat="Para relaxar"
                >
                  <img
                    {...foto('midia/6d02aceb1b95d9e1.webp', CARTAO)}
                    alt="Perspectiva ilustrada da sala de massagem e repouso"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Relaxar</span>
                  <div className="amenity__txt">
                    <div className="nm">Salão de Massagem e Repouso</div>
                    <div className="ds">
                      Um espaço feito para o seu autocuidado.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/485bdd3eaa5f3033.webp"
                  data-name="SPA com Hidromassagem"
                  data-cat="Para relaxar"
                >
                  <img
                    {...foto('midia/485bdd3eaa5f3033.webp', CARTAO)}
                    alt="Perspectiva ilustrada do SPA com hidromassagem"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Relaxar</span>
                  <div className="amenity__txt">
                    <div className="nm">SPA com Hidromassagem</div>
                    <div className="ds">
                      Bem-estar à sua disposição, com vista para a serra.
                    </div>
                  </div>
                </article>
              </div>
            </div>
            {/* Família & praticidade */}
            <div className="lazer-panel" data-panel="familia">
              <div className="lazer-grid" data-gallery="familia">
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/fc157628c31ea597.webp"
                  data-name="Playground"
                  data-cat="Família &amp; praticidade"
                >
                  <img
                    {...foto('midia/fc157628c31ea597.webp', CARTAO)}
                    alt="Perspectiva ilustrada do playground"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Família</span>
                  <div className="amenity__txt">
                    <div className="nm">Playground</div>
                    <div className="ds">Segurança e diversão para o seu filho.</div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/a494b617c2efda1b.webp"
                  data-name="Brinquedoteca"
                  data-cat="Família &amp; praticidade"
                >
                  <img
                    {...foto('midia/a494b617c2efda1b.webp', CARTAO)}
                    alt="Perspectiva ilustrada da brinquedoteca"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Família</span>
                  <div className="amenity__txt">
                    <div className="nm">Brinquedoteca</div>
                    <div className="ds">
                      Porque a sua felicidade é ver o seu filho feliz.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="web/renders/pet.jpg"
                  data-name="Pet Activities"
                  data-cat="Família &amp; praticidade"
                >
                  <img
                    {...foto('a043.jpg', CARTAO)}
                    alt="Perspectiva ilustrada do espaço pet activities"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Família</span>
                  <div className="amenity__txt">
                    <div className="nm">Pet Activities</div>
                    <div className="ds">
                      Um verdadeiro mimo para o seu bichinho de estimação.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/57b15931f98256f8.webp"
                  data-name="Coworking"
                  data-cat="Família &amp; praticidade"
                >
                  <img
                    {...foto('midia/57b15931f98256f8.webp', CARTAO)}
                    alt="Perspectiva ilustrada do coworking"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Conveniência</span>
                  <div className="amenity__txt">
                    <div className="nm">Coworking</div>
                    <div className="ds">
                      Estrutura completa para trabalhar de onde quiser.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/23a5049e0c8465b2.webp"
                  data-name="Espaço Delivery"
                  data-cat="Família &amp; praticidade"
                >
                  <img
                    {...foto('midia/23a5049e0c8465b2.webp', CARTAO)}
                    alt="Perspectiva ilustrada do espaço delivery"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Conveniência</span>
                  <div className="amenity__txt">
                    <div className="nm">Espaço Delivery</div>
                    <div className="ds">
                      Organização e segurança para o condomínio.
                    </div>
                  </div>
                </article>
                <article
                  className="amenity"
                  data-lb=""
                  data-full="midia/21b2d1257cc74013.webp"
                  data-name="Mercado Conveniência"
                  data-cat="Família &amp; praticidade"
                >
                  <img
                    {...foto('midia/21b2d1257cc74013.webp', CARTAO)}
                    alt="Perspectiva ilustrada do mercado conveniência"
                  />
                  <div className="amenity__veil"></div>
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                  <span className="amenity__tag">Conveniência</span>
                  <div className="amenity__txt">
                    <div className="nm">Mercado Conveniência</div>
                    <div className="ds">Praticidade a qualquer hora do dia.</div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ PLANTAS ============ */}
      <section className="pad" id="plantas" data-screen-label="Plantas">
        <div className="container">
          <div className="shead" data-surge="">
            <span className="eyebrow">Plantas &amp; tipologias</span>
            <h2 className="h2">
              Cada metragem com <span className="serif-accent">2 opções</span> de
              planta
            </h2>
            <p className="lead">
              Plantas racionais, confortáveis e de dimensões generosas, todas
              com ambientes abertos e integrados. Cada torre tem a sua metragem
              e oferece duas opções de planta, para o seu jeito de morar. Toque
              em uma planta para ampliar.
            </p>
          </div>

          <TerracePlantas empreendimento={TERRACE} />
        </div>
      </section>

      {/* ============ DIFERENCIAIS DOS APTOS ============ */}
      <section
        className="pad bg-slate"
        id="diferenciais"
        data-screen-label="Diferenciais"
      >
        <div className="container">
          <div className="split img-left">
            <figure className="media-fig" data-surge="" data-gallery="varanda">
              <div
                className="moldura media-tall"
                data-lb=""
                data-full="midia/6601e50204a5eccb.webp"
                data-name="Varanda gourmet"
                data-cat="Apartamentos"
              >
                <img
                  {...foto('midia/6601e50204a5eccb.webp', METADE)}
                  alt="Perspectiva ilustrada da varanda gourmet com vista"
                />
                <button className="amenity__zoom" aria-label="Ampliar">
                  <svg viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="7"></circle>
                    <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                  </svg>
                </button>
              </div>
              <figcaption>Perspectiva ilustrada da varanda gourmet</figcaption>
            </figure>
            <div>
              <span className="eyebrow" data-surge="" style={{ color: '#d7989b' }}>
                Por dentro
              </span>
              <h2 className="h2" data-surge="">
                Grandes diferenciais
                <br />
                fazem um{' '}
                <span className="serif-accent" style={{ color: '#d7989b' }}>
                  grande projeto
                </span>
              </h2>
              <p className="lead" data-surge="">
                Living integrado e longitudinal, varanda ampla e pé-direito de
                até 2,70 m. Ambientes abertos, banhados de luz, com a Serra do
                Japi sempre à vista.
              </p>
              <p data-surge="" style={{ color: 'var(--txt-invert-soft)' }}>
                Acabamentos premium, infraestrutura completa de ar-condicionado
                e automação, e uma estrutura que permite flexibilização e
                personalização do seu lar.
              </p>
            </div>
          </div>

          <div className="roleta" data-surge="" data-roleta="" data-gallery="interiores">
            <div className="roleta__head">
              <div>
                <span className="eyebrow" style={{ color: '#d7989b' }}>
                  Ambientes decorados
                </span>
                <h3 className="h3" style={{ color: '#fff', marginTop: '6px' }}>
                  Passeie pelos interiores
                </h3>
              </div>
              <div className="roleta__arrows">
                <button className="roleta__btn prev" aria-label="Anterior">
                  <svg viewBox="0 0 24 24">
                    <path d="M15 6l-6 6 6 6"></path>
                  </svg>
                </button>
                <button className="roleta__btn next" aria-label="Próxima">
                  <svg viewBox="0 0 24 24">
                    <path d="M9 6l6 6-6 6"></path>
                  </svg>
                </button>
              </div>
            </div>
            <div className="roleta__track">
              <div className="roleta__slide">
                <div
                  className="roleta__media"
                  data-lb=""
                  data-full="midia/83cc7ddfc0a82273.webp"
                  data-name="Living Integrado"
                  data-cat="Apartamentos"
                >
                  <img
                    {...foto('midia/83cc7ddfc0a82273.webp', LARGA)}
                    alt="Perspectiva ilustrada do living integrado com vista"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div className="roleta__label">Living Integrado</div>
                <div className="roleta__sub">
                  Sala, jantar e cozinha em um único ambiente, com vista.
                </div>
              </div>
              <div className="roleta__slide">
                <div
                  className="roleta__media"
                  data-lb=""
                  data-full="midia/2ac78177a816dc6e.webp"
                  data-name="Living &amp; Varanda"
                  data-cat="Apartamentos"
                >
                  <img
                    {...foto('midia/2ac78177a816dc6e.webp', LARGA)}
                    alt="Perspectiva ilustrada do living com varanda"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div className="roleta__label">Living &amp; Varanda</div>
                <div className="roleta__sub">
                  Integração total entre o interior e a varanda gourmet.
                </div>
              </div>
              <div className="roleta__slide">
                <div
                  className="roleta__media"
                  data-lb=""
                  data-full="midia/6601e50204a5eccb.webp"
                  data-name="Living Ampliado"
                  data-cat="Apartamentos"
                >
                  <img
                    {...foto('midia/6601e50204a5eccb.webp', LARGA)}
                    alt="Perspectiva ilustrada do living ampliado"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div className="roleta__label">Living Ampliado</div>
                <div className="roleta__sub">
                  Mais espaço para receber e viver bem.
                </div>
              </div>
              <div className="roleta__slide">
                <div
                  className="roleta__media"
                  data-lb=""
                  data-full="midia/3ee9333d6e403455.webp"
                  data-name="Cozinha Integrada"
                  data-cat="Apartamentos"
                >
                  <img
                    {...foto('midia/3ee9333d6e403455.webp', LARGA)}
                    alt="Perspectiva ilustrada da cozinha integrada ao living"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div className="roleta__label">Cozinha Integrada</div>
                <div className="roleta__sub">
                  Marcenaria sob medida e acabamentos premium.
                </div>
              </div>
              <div className="roleta__slide">
                <div
                  className="roleta__media"
                  data-lb=""
                  data-full="midia/3465f6fa92154ec2.webp"
                  data-name="Suíte Master"
                  data-cat="Apartamentos"
                >
                  <img
                    {...foto('midia/3465f6fa92154ec2.webp', LARGA)}
                    alt="Perspectiva ilustrada da suíte master com closet"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div className="roleta__label">Suíte Master</div>
                <div className="roleta__sub">
                  Closet integrado e varanda privativa (opções).
                </div>
              </div>
              <div className="roleta__slide">
                <div
                  className="roleta__media"
                  data-lb=""
                  data-full="midia/8373eec2cb13341e.webp"
                  data-name="Suíte com Closet"
                  data-cat="Apartamentos"
                >
                  <img
                    {...foto('midia/8373eec2cb13341e.webp', LARGA)}
                    alt="Perspectiva ilustrada da suíte com closet"
                  />
                  <button className="amenity__zoom" aria-label="Ampliar">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="7"></circle>
                      <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                    </svg>
                  </button>
                </div>
                <div className="roleta__label">Suíte com Closet</div>
                <div className="roleta__sub">
                  Conforto e privacidade na área íntima.
                </div>
              </div>
            </div>
          </div>

          <div className="feat-grid">
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M2 20h20M4 20V9l8-5 8 5v11M9 20v-6h6v6"></path>
              </svg>
              <div className="ft">Vista permanente</div>
              <div className="fd">
                Desenho do empreendimento garante vista livre para a Serra do
                Japi.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <circle cx="12" cy="8" r="4"></circle>
                <path d="M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2"></path>
              </svg>
              <div className="ft">Reconhecimento facial</div>
              <div className="fd">
                Hall e elevador social exclusivos com reconhecimento facial.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <rect x="6" y="3" width="12" height="18" rx="1.5"></rect>
                <path d="M10 7h4M12 17v.01"></path>
              </svg>
              <div className="ft">3 elevadores por torre</div>
              <div className="fd">
                2 sociais e 1 de serviço, com circulações independentes.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <rect x="3" y="6" width="18" height="12" rx="1.5"></rect>
                <path d="M3 10h18"></path>
              </svg>
              <div className="ft">Living longitudinal</div>
              <div className="fd">
                Living integrado e ampliado, com varanda ampla.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7"></path>
              </svg>
              <div className="ft">Suíte Master</div>
              <div className="fd">
                Banho amplo, cuba dupla, closet e varanda privativa (opções).
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M5 21V7l7-4 7 4v14M9 21v-5h6v5"></path>
                <path d="M12 3v18"></path>
              </svg>
              <div className="ft">Mínimo 3 vagas</div>
              <div className="fd">
                De 3 a 4 vagas por apartamento, além de depósito privativo.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M12 2v20M2 12h20"></path>
                <circle cx="12" cy="12" r="9"></circle>
              </svg>
              <div className="ft">Infra completa</div>
              <div className="fd">
                Ar-condicionado, pontos USB, água quente e máquina de lavar
                louça.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M5 12h14M12 5v14" transform="rotate(45 12 12)"></path>
                <rect x="4" y="4" width="16" height="16" rx="2"></rect>
              </svg>
              <div className="ft">Automação &amp; Wi-Fi</div>
              <div className="fd">
                Automação por wi-fi e assistente virtual. Caixilhos pretos.
              </div>
            </div>
            <div className="feat" data-surge="">
              <svg className="fi" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M4 6h16M4 12h16M4 18h10"></path>
              </svg>
              <div className="ft">Conforto acústico</div>
              <div className="fd">
                Janelas antirruído e laje com tratamento acústico na área
                íntima.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ ASSINATURAS ============ */}
      <section
        className="pad bg-cream"
        id="assinaturas"
        data-screen-label="Assinaturas"
      >
        <div className="container">
          <div className="shead" data-surge="">
            <span className="eyebrow">Assinaturas</span>
            <h2 className="h2">
              Exclusividade que ganha vida em{' '}
              <span className="serif-accent">cada detalhe</span>
            </h2>
            <p className="lead">
              Um time de referência nacional reuniu arquitetura, paisagismo e
              interiores para criar uma nova forma de viver em Jundiaí.
            </p>
          </div>

          <div className="team">
            <article className="member" data-surge="">
              <div className="photo">
                <img
                  {...foto('a002.jpg', RETRATO)}
                  alt="Fernando Rivaben, arquiteto responsável pelas torres"
                />
              </div>
              <div className="role">Torres</div>
              <div className="nm">Fernando Rivaben</div>
              <div className="bio">
                Sócio-fundador da Rivaben Arquitetura, formado pela FAU
                PUC-Campinas (1981). São 30 anos e mais de 500 projetos no
                interior de São Paulo.
              </div>
            </article>
            <article className="member" data-surge="">
              <div className="photo">
                <img
                  {...foto('a007.jpg', RETRATO)}
                  alt="Martha Gavião, arquiteta paisagista responsável pelo paisagismo"
                />
              </div>
              <div className="role">Paisagismo</div>
              <div className="nm">Martha Gavião</div>
              <div className="bio">
                Quase 40 anos de profissão. Formada pela PUC-Campinas, com
                mestrado pela FAU-USP na área de Paisagem e Ambiente.
              </div>
            </article>
            <article className="member" data-surge="">
              <div className="photo">
                <img
                  {...foto('a001.jpg', RETRATO)}
                  alt="Nivaldo J. Callegari, arquiteto responsável pelo projeto arquitetônico"
                />
              </div>
              <div className="role">Projeto arquitetônico</div>
              <div className="nm">Nivaldo J. Callegari</div>
              <div className="bio">
                Arquiteto urbanista formado pela PUC (1984). Concretizou mais de
                5 milhões de m² em empreendimentos por todo o Brasil.
              </div>
            </article>
            <article className="member" data-surge="">
              <div className="photo">
                <img
                  {...foto('a006.jpg', RETRATO)}
                  alt="Luiza e Thaisa Bohrer, responsáveis pela decoração das áreas comuns"
                />
              </div>
              <div className="role">Áreas comuns</div>
              <div className="nm">Bohrer Arquitetos</div>
              <div className="bio">
                Luiza e Thaisa Bohrer assinam a decoração, com estética
                atemporal e mobiliário sofisticado alinhados à proposta do
                empreendimento.
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ============ SOBRE A AUTEN ============ */}
      <section className="pad bg-ink" id="auten" data-screen-label="Auten">
        <div className="container">
          <div className="split wide-img">
            <div>
              <span className="eyebrow" data-surge="" style={{ color: '#d7989b' }}>
                A incorporadora
              </span>
              <h2 className="h2" data-surge="">
                Auten: 37 anos
                <br />
                fazendo da exclusividade
                <br />
                um{' '}
                <span className="serif-accent" style={{ color: '#d7989b' }}>
                  novo padrão
                </span>
              </h2>
              <p className="lead" data-surge="">
                Desenvolver projetos autênticos, com a tradição e a expertise de
                37 anos. A localização privilegiada é um dos nossos principais
                pilares, acreditamos que existe o lugar certo para colecionar
                as melhores memórias.
              </p>
              <p data-surge="" style={{ color: 'var(--txt-invert-soft)' }}>
                Para nós, a primeira impressão é a que fica. Cada empreendimento
                possui fachadas únicas, pensadas para tornar inesquecível a
                experiência de dar o primeiro passo rumo a uma nova forma de
                viver.
              </p>
              <div className="stat-row" data-surge="">
                <div>
                  <div className="num">
                    <span data-conta="">37</span>
                  </div>
                  <div className="lbl">Anos de tradição e expertise</div>
                </div>
                <div>
                  <div className="num">
                    <span data-conta="">104</span>
                  </div>
                  <div className="lbl">
                    Residências exclusivas no Terrace Serra do Japi
                  </div>
                </div>
              </div>
            </div>
            <div className="auten-collage" data-surge="">
              <figure className="ac-tall">
                <img
                  {...foto('a004.jpg', CARTAO)}
                  alt="Família aproveitando momentos em casa"
                />
              </figure>
              <figure className="ac-sm">
                <img
                  {...foto('midia/3465f6fa92154ec2.webp', CARTAO)}
                  alt="Perspectiva ilustrada da suíte master"
                />
              </figure>
              <figure className="ac-sm">
                <img
                  {...foto('midia/83cc7ddfc0a82273.webp', CARTAO)}
                  alt="Perspectiva ilustrada do living integrado"
                />
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* ============ CONTATO / FORM ============ */}
      <section className="pad-sm bg-cream" id="contato" data-screen-label="Contato">
        <div className="container">
          <div className="cta-wrap" data-gallery="cta" data-surge="">
            <div
              className="cta-media"
              data-lb=""
              data-full="midia/6a4fef628895fa37.webp"
              data-name="Piscina com vista para a Serra do Japi"
              data-cat="Lazer"
              style={{ cursor: 'pointer' }}
            >
              <img
                {...foto('midia/6a4fef628895fa37.webp', INTEIRA)}
                alt="Perspectiva ilustrada da piscina com vista para a Serra do Japi"
              />
              <LinhaDaSerra contorno={PISCINA} />
              <div className="cta-media__scrim"></div>
              <button
                className="amenity__zoom"
                aria-label="Ampliar"
                style={{ opacity: 1 }}
              >
                <svg viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7"></circle>
                  <path d="M21 21l-4.3-4.3M11 8v6M8 11h6"></path>
                </svg>
              </button>
              <div className="cta-media__quote">
                <p>
                  Respire fundo. A sua vista permanente para a Serra do Japi
                  começa aqui.
                </p>
              </div>
            </div>
            <div className="cta-form">
              <span className="eyebrow">Agende sua visita</span>
              <h3 className="h3" style={{ marginBottom: '8px' }}>
                Fale com a Lotus Brokers
              </h3>
              <p style={{ marginBottom: '28px', color: 'var(--txt-soft)' }}>
                Receba o material completo, plantas e condições. Atendimento
                exclusivo e sem compromisso.
              </p>
              <Pedido id="contato-final" empreendimento={TERRACE} botao="Quero conhecer o Terrace" />
              <div className="form-direct">
                ou fale agora:{' '}
                <a
                  href="https://wa.me/5511926143393?text=Ol%C3%A1!%20Tenho%20interesse%20no%20Terrace%20Serra%20do%20Japi."
                  target="_blank"
                  rel="noopener"
                >
                  +55 11 92614-3393
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Outros lançamentos: vem pronto da page.tsx (components/OutrosLancamentos). */}
      {outrosLancamentos}

      {/* ============ FOOTER ============ */}
      <footer className="footer" id="rodape">
        <div className="container">
          <div className="footer__top">
            <div>
              <img loading="lazy"
                className="footer__logo"
                src={`${IMG}/a010.png`}
                alt="Terrace Serra do Japi"
              />
              <p
                style={{
                  marginTop: '22px',
                  color: 'var(--txt-invert-soft)',
                  maxWidth: '38ch',
                }}
              >
                Residências de 157 a 203 m² com vista permanente para a Serra do
                Japi. Incorporação Auten.
              </p>
            </div>
            <div>
              <h4>Empreendimento</h4>
              <a href="#localizacao">Localização</a>
              <a href="#empreendimento">O empreendimento</a>
              <a href="#lazer">Lazer</a>
              <a href="#plantas">Plantas</a>
              <a href="#assinaturas">Assinaturas</a>
            </div>
            <div>
              <h4>Atendimento</h4>
              <a
                href="https://wa.me/5511926143393"
                target="_blank"
                rel="noopener"
              >
                WhatsApp · +55 11 92614-3393
              </a>
              <a
                href="https://www.google.com/maps/place/Av.+Dr.+Adilson+Rodrigues,+151+-+Jardim+das+Samambaias,+Jundia%C3%AD+-+SP"
                target="_blank"
                rel="noopener"
              >
                Av. Dr. Adilson Rodrigues, 151
              </a>
              <a href="#contato">Jardim das Samambaias · Jundiaí / SP</a>
              <a href="#contato" style={{ color: 'var(--rose)', marginTop: '8px' }}>
                Agende sua visita →
              </a>
            </div>
          </div>
          <p className="footer__legal">
            O Condomínio Terrace Serra do Japi é um projeto de construção
            aprovado pela Prefeitura Municipal de Jundiaí/SP, objeto da Aprovação
            de edifício n.º 2022/2043 expedida em 11 de maio de 2023.
            Incorporação registrada no 2º Oficial de Registro de Imóveis de
            Jundiaí/SP. Todas as imagens
            deste material são meramente ilustrativas e sujeitas a alterações. O
            projeto será executado de acordo com o memorial descritivo, inclusive
            equipamentos, acabamentos e a decoração das áreas comuns. Projeto
            executivo em desenvolvimento, podendo sofrer alterações durante a
            compatibilização técnica. A vegetação que compõe o paisagismo é
            ilustrativa e representa o porte adulto de referência das espécies;
            na entrega, a vegetação apresentará diferença de tamanho, pois será
            entregue com o plantio de mudas nos termos do projeto. Lotus Brokers
            atua na intermediação imobiliária deste empreendimento.
          </p>
          <div className="footer__bottom">
            <span>
              © <span id="year">2026</span> Lotus Brokers · Incorporação Auten
            </span>
            <span>Terrace Serra do Japi · Jundiaí / SP</span>
          </div>
        </div>
      </footer>

      <a
        className="wa-float"
        href="https://wa.me/5511926143393?text=Ol%C3%A1!%20Tenho%20interesse%20no%20Terrace%20Serra%20do%20Japi."
        target="_blank"
        rel="noopener"
        aria-label="Fale no WhatsApp"
      >
        <svg viewBox="0 0 32 32">
          <path d="M16 .5C7.4.5.5 7.4.5 16c0 2.8.7 5.4 2 7.8L.5 31.5l7.9-2c2.3 1.2 4.9 1.9 7.6 1.9 8.6 0 15.5-6.9 15.5-15.5S24.6.5 16 .5zm0 28.3c-2.4 0-4.7-.6-6.7-1.8l-.5-.3-4.7 1.2 1.3-4.6-.3-.5c-1.3-2.1-2-4.5-2-7 0-7.2 5.9-13.1 13.1-13.1S29.1 8.8 29.1 16 23.2 28.8 16 28.8zm7.2-9.8c-.4-.2-2.3-1.2-2.7-1.3-.4-.1-.6-.2-.9.2-.3.4-1 1.3-1.2 1.5-.2.2-.4.3-.8.1-.4-.2-1.7-.6-3.2-2-1.2-1-2-2.4-2.2-2.8-.2-.4 0-.6.2-.8.2-.2.4-.4.5-.7.2-.2.2-.4.4-.7.1-.3.1-.5 0-.7-.1-.2-.9-2.1-1.2-2.9-.3-.8-.6-.7-.9-.7h-.7c-.2 0-.6.1-1 .5-.3.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.9c.2.2 2.6 4 6.4 5.6.9.4 1.6.6 2.1.8.9.3 1.7.2 2.3.1.7-.1 2.3-.9 2.6-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5z"></path>
        </svg>
      </a>
    </div>
  );
}
