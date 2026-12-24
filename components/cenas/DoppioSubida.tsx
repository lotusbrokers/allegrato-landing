'use client';

/**
 * A subida do Doppio, a abertura da página: rolar sobe o prédio, da entrada na
 * rua até as coberturas, e uma régua marca a altura.
 *
 * No computador a cena fica presa na tela e a rolagem leva de um andar ao
 * outro: a foto de cima desce no lugar da de baixo, com a laje entre as duas. No
 * celular, em janela baixa ou com menos movimento, os andares viram uma
 * sequência comum de telas, sem perder texto nem foto.
 *
 * As alturas são do material do empreendimento: lazer a 12 m da rua, primeiro
 * apartamento a 16 m e pé-direito de 5,60 m. A altura das coberturas não está
 * nele: por isso a régua tem uma quebra antes do topo e não escreve metros ali.
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { LARGURAS_CAPA_EM_TELA_CHEIA, imagemOtimizada } from '@/lib/imagem-otimizada';
import { acompanharRolagem, entreParadas, menosMovimento, numeroNoCaminho } from '@/lib/movimento';
import s from './DoppioSubida.module.css';

/** O mesmo @media da cena presa em DoppioSubida.module.css. */
const CENA_PRESA =
  '(min-width: 1024px) and (min-height: 580px) and (prefers-reduced-motion: no-preference) and (scripting: enabled)';

/**
 * A entrada recortada em pé: é o que cabe na tela do celular, com metade do peso. O
 * mesmo @media, com a posição do recorte, está em DoppioSubida.module.css.
 */
const ENTRADA_EM_PE = {
  media: '(max-width: 600px) and (orientation: portrait)',
  srcSet: imagemOtimizada('/doppio-jundiai/midia/entrada-em-pe.webp', [640, 1080]).srcSet,
  sizes: '80vw',
};

const LAZER = 12;
const PRIMEIRO_APARTAMENTO = 16;
const PE_DIREITO = 5.6;

/** % da régua por metro. Ela fica em escala até o teto do primeiro living. */
const ESCALA = 79.2 / (PRIMEIRO_APARTAMENTO + PE_DIREITO);

type Parada = {
  /** Nome e altura no botão da régua. */
  nome: string;
  marca: string;
  /** O que a leitura da régua quer dizer nesta parada. */
  legenda: string;
  /** Posição na régua, em %. O rótulo do living fica no meio do vão dele. */
  regua: number;
  rotulo?: number;
  foto: string;
  alt: string;
  credito: string;
  /** Parte da foto que fica na tela quando ela é cortada nos lados: 0 é a esquerda, 1 a direita. */
  foco: number;
  /** O mesmo na vertical, quando ela é cortada em cima e embaixo: 0 é o alto. */
  focoVertical?: number;
  /** Na cena presa, afasta a foto do texto quando o assunto dela está à esquerda. */
  recuo?: string;
  /** O que o colchete do logo enquadra, em % da foto. */
  mira: { left: string; top: string; width: string; height: string };
};

const PARADAS: Parada[] = [
  {
    nome: 'Rua',
    marca: '0 m',
    legenda: 'role para subir',
    regua: 0,
    foto: '/doppio-jundiai/midia/a1c9609202096602.webp',
    alt: 'Entrada coberta e fachada do Doppio Jundiaí vistas da rua, perspectiva artística preliminar',
    credito: 'Entrada do Doppio',
    foco: 0.6,
    mira: { left: '52%', top: '45%', width: '22%', height: '38%' },
  },
  {
    nome: 'Lazer',
    marca: `${LAZER} m`,
    legenda: 'da rua',
    regua: LAZER * ESCALA,
    foto: '/doppio-jundiai/a011.jpg',
    alt: 'Club House do Doppio Jundiaí com mesas ao ar livre e piscina, perspectiva artística preliminar',
    credito: 'Club House com piscina',
    foco: 0.85,
    mira: { left: '54%', top: '57%', width: '24%', height: '35%' },
  },
  {
    nome: '1º apartamento',
    marca: `${PRIMEIRO_APARTAMENTO} m`,
    legenda: 'da rua',
    regua: PRIMEIRO_APARTAMENTO * ESCALA,
    foto: '/doppio-jundiai/a002.jpg',
    alt: 'Janelas altas da fachada do Doppio Jundiaí com a cidade ao fundo, perspectiva artística preliminar',
    credito: 'Fachada, com a cidade ao fundo',
    foco: 0.18,
    recuo: '24%',
    mira: { left: '12%', top: '55%', width: '33.5%', height: '43%' },
  },
  {
    nome: 'Living duplo',
    marca: '5,60 m',
    legenda: 'de pé-direito',
    regua: (PRIMEIRO_APARTAMENTO + PE_DIREITO) * ESCALA,
    rotulo: (PRIMEIRO_APARTAMENTO + PE_DIREITO / 2) * ESCALA,
    foto: '/doppio-jundiai/midia/6748d6a3499b65cd.webp',
    alt: 'Living com pé-direito duplo de 5,60 m, perspectiva artística preliminar',
    credito: 'Living com pé-direito duplo de 5,60 m',
    foco: 0.88,
    mira: { left: '50%', top: '11%', width: '32%', height: '63%' },
  },
  {
    nome: 'Coberturas',
    marca: 'Topo',
    legenda: 'da torre',
    regua: 100,
    foto: '/doppio-jundiai/midia/861562a30a34a09c.webp',
    alt: 'Doppio Jundiaí ao entardecer, em Campos Elísios, perspectiva artística preliminar',
    credito: 'Doppio ao entardecer, em Campos Elísios',
    foco: 1,
    focoVertical: 0,
    mira: { left: '58%', top: '10.5%', width: '25%', height: '19%' },
  },
];

const ULTIMA = PARADAS.length - 1;
const LIVING = 3;

/** O que a régua escreve no caminho: metros da rua, depois o pé-direito do living. */
function leituraDaRegua(posicao: number): string {
  // O número vira junto com a legenda, no meio do caminho entre dois andares.
  if (posicao >= LIVING + 0.5) return 'Topo';
  const chegadaAoLiving = (posicao - (LIVING - 0.5)) * 2;
  if (chegadaAoLiving >= 0) return `${numeroNoCaminho('5,60', Math.min(1, chegadaAoLiving))} m`;
  const metros =
    posicao < 1 ? posicao * LAZER : LAZER + Math.min(1, posicao - 1) * (PRIMEIRO_APARTAMENTO - LAZER);
  return `${Math.round(metros)} m`;
}

function posicaoNaRegua(posicao: number): number {
  const abaixo = Math.floor(posicao);
  const acima = Math.min(ULTIMA, abaixo + 1);
  return PARADAS[abaixo].regua + (PARADAS[acima].regua - PARADAS[abaixo].regua) * (posicao - abaixo);
}

/** Rola a página até um andar, esteja a cena presa ou em sequência. */
function subirAte(parada: number) {
  const cena = document.getElementById('topo');
  if (!cena) return;
  const behavior = menosMovimento() ? 'instant' : 'smooth';
  if (!window.matchMedia(CENA_PRESA).matches) {
    cena.querySelectorAll('article')[parada].scrollIntoView({ behavior });
    return;
  }
  const comeco = cena.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: comeco + ((cena.offsetHeight - window.innerHeight) * parada) / ULTIMA, behavior });
}

/** Para o item "Conceito" do menu, que agora é a parada do living. */
export const subirAoConceito = () => subirAte(LIVING);

export default function DoppioSubida({
  whatsapp,
  aoPedir,
  aoVerPlantas,
}: {
  /** Conversa geral, para o botão da primeira tela. */
  whatsapp: string;
  /** Leva ao formulário com o pedido escrito, com artigo: "o material do lazer". */
  aoPedir: (pedido: string) => void;
  aoVerPlantas: (aba: 'tipo' | 'plana') => void;
}) {
  const cena = useRef<HTMLElement>(null);
  const leitura = useRef<HTMLElement>(null);
  const [parada, setParada] = useState(0);
  // Fotos pedidas antes de entrar na tela. A primeira página carrega sozinha com
  // a da rua; depois, duas andam sempre na frente de quem sobe.
  const [adiantadas, setAdiantadas] = useState(0);

  useEffect(() => {
    const el = cena.current;
    if (!el) return;
    const presa = window.matchMedia(CENA_PRESA);

    const posicionar = (progresso: number) => {
      const rolagem = progresso * ULTIMA;
      const posicao = entreParadas(rolagem);
      el.style.setProperty('--subida', posicao.toFixed(4));
      el.style.setProperty('--regua', posicaoNaRegua(posicao).toFixed(2));
      if (leitura.current) leitura.current.textContent = leituraDaRegua(posicao);
      setParada(Math.round(rolagem));
    };
    const adiantar = () => presa.matches && setAdiantadas(2);

    let parar = () => {};
    const ligar = () => {
      parar();
      parar = presa.matches ? acompanharRolagem(el, posicionar) : () => {};
      if (document.readyState === 'complete') adiantar();
    };
    ligar();
    window.addEventListener('load', adiantar);
    presa.addEventListener('change', ligar);
    return () => {
      parar();
      window.removeEventListener('load', adiantar);
      presa.removeEventListener('change', ligar);
    };
  }, []);

  // Quem abre a página em #conceito: dentro da cena presa, o navegador não acha o andar.
  useEffect(() => {
    if (window.location.hash === '#conceito') subirAoConceito();
  }, []);

  // Quem chega pelo Tab num botão de outro andar é levado até ele. O foco sozinho não
  // serve de aviso: ele volta ao último botão quando a pessoa retorna de outra aba.
  const aoSoltarTecla = (tecla: string, i: number) => {
    if (tecla === 'Tab' && i !== parada && window.matchMedia(CENA_PRESA).matches) subirAte(i);
  };

  const textos: ReactNode[] = [
    <>
      <p className={s.sobretitulo}>Breve Lançamento · Campos Elísios · Jundiaí</p>
      <h1>
        O ícone de sofisticação está nascendo no <em>Jardim Campos Elísios</em>.
      </h1>
      <p>
        Living com pé-direito duplo de 5,60 m. Apartamentos de <strong>156 a 210 m²</strong> e coberturas
        de <strong>307 a 442 m²</strong>.
      </p>
      <div className={s.acoes}>
        <a className="btn-gold" href="#contato">
          Quero conhecer
        </a>
        <a className="btn-ghost" href={whatsapp} target="_blank" rel="noopener">
          Falar no WhatsApp
        </a>
        <a className={s.atalho} href="#plantas">
          Ir direto às plantas
        </a>
      </div>
    </>,
    <>
      <p className={s.sobretitulo}>4º pavimento · 12 m da rua</p>
      <h2>Mais de 1.700 m² de lazer acima da rua</h2>
      <p>
        Piscina, spa, fitness com equipamentos TechnoGym e Club House com churrasqueira e piscina. São mais
        de 20 opções, entregues equipadas e decoradas.
      </p>
      <div className={s.acoes}>
        <button type="button" className="btn-gold" onClick={() => aoPedir('o material do lazer')}>
          Quero o material do lazer
        </button>
        <a className={s.atalho} href="#lazer">
          Ver os ambientes
        </a>
      </div>
    </>,
    <>
      <p className={s.sobretitulo}>5º andar · 16 m da rua</p>
      <h2>O primeiro apartamento já começa a 16 metros</h2>
      <p>
        Apartamentos tipo de 156 a 210 m², com 3 ou 4 suítes e opção de living ampliado. Todos com hall social
        privativo e depósito.
      </p>
      <div className={s.acoes}>
        <button
          type="button"
          className="btn-gold"
          onClick={() => aoPedir('os valores dos apartamentos de 156 a 210 m²')}
        >
          Quero os valores
        </button>
        <button type="button" className={s.atalho} onClick={() => aoVerPlantas('tipo')}>
          Ver as plantas
        </button>
      </div>
    </>,
    <>
      <p className={s.sobretitulo}>O Conceito</p>
      <h2>
        Há espaços que abrigam. <br />E há espaços que <em className={s.manuscrito}>elevam</em>.
      </h2>
      <p>
        No Doppio Jundiaí, cada ambiente foi pensado para ampliar a luz, o olhar e as sensações. O pé-direito
        duplo não é apenas uma escolha arquitetônica, é uma expressão de liberdade, respiro e imponência.
      </p>
      <p>
        O design dialoga com o conforto. A sofisticação se revela em cada linha, cada textura, cada detalhe
        que transforma o morar em arte.
      </p>
      <dl className={s.numeros}>
        <div>
          <dt>Living duplo</dt>
          <dd>5,60 m</dd>
        </div>
        <div>
          <dt>Suítes</dt>
          <dd>3 e 4</dd>
        </div>
        <div>
          <dt>Vagas</dt>
          <dd>3 a 5</dd>
        </div>
      </dl>
      <div className={s.acoes}>
        <a className="btn-gold" href="#tour-virtual">
          Entrar no tour virtual
        </a>
      </div>
    </>,
    <>
      <p className={s.sobretitulo}>Topo da torre</p>
      <h2>No alto, coberturas de 307 a 442 m²</h2>
      <p>
        Planas, em um único pavimento, ou duplex, com dois pavimentos integrados. Todas têm 4 suítes e 4 ou 5
        vagas.
      </p>
      <div className={s.acoes}>
        <button type="button" className="btn-gold" onClick={() => aoPedir('uma cobertura, de 307 a 442 m²')}>
          Quero uma cobertura
        </button>
        <button type="button" className={s.atalho} onClick={() => aoVerPlantas('plana')}>
          Ver as plantas das coberturas
        </button>
      </div>
    </>,
  ];

  return (
    <section ref={cena} id="topo" className={s.subida} style={{ '--trechos': ULTIMA } as CSSProperties}>
      <div className={s.palco}>
        {PARADAS.map((p, i) => (
          <article
            key={p.nome}
            id={i === LIVING ? 'conceito' : undefined}
            className={s.parada}
            style={
              { '--i': i, '--foco': p.foco, '--foco-vertical': p.focoVertical, '--recuo': p.recuo } as CSSProperties
            }
            data-ativa={i === parada || undefined}
            data-recuada={p.recuo ? '' : undefined}
            onKeyUp={(e) => aoSoltarTecla(e.key, i)}
          >
            <div className={s.foto}>
              <div className={s.janela}>
                <div className={s.quadro}>
                  <picture>
                    {i === 0 && <source {...ENTRADA_EM_PE} />}
                    <img
                      {...imagemOtimizada(p.foto, i === 0 ? LARGURAS_CAPA_EM_TELA_CHEIA : undefined)}
                      sizes={i === 0 ? '100vw' : '(max-width: 860px) 100vw, max(100vw, 178vh)'}
                      alt={p.alt}
                      fetchPriority={i === 0 ? 'high' : undefined}
                      loading={i === 0 || i <= parada + adiantadas ? 'eager' : 'lazy'}
                    />
                  </picture>
                  <i className={s.mira} style={p.mira} aria-hidden="true" />
                </div>
              </div>
              <span className={s.altura} aria-hidden="true">
                {p.marca}
              </span>
            </div>
            <div className={`container ${s.texto}`}>
              <div className={s.bloco}>{textos[i]}</div>
              <small className={s.credito}>{p.credito} · perspectiva artística preliminar</small>
            </div>
          </article>
        ))}

        <nav className={s.regua} aria-label="Andares do Doppio">
          {PARADAS.map((p, i) => (
            <button
              key={p.nome}
              type="button"
              style={{ bottom: `${p.rotulo ?? p.regua}%` }}
              aria-current={i === parada ? 'step' : undefined}
              onClick={() => subirAte(i)}
            >
              {p.nome} <b>{p.marca}</b>
            </button>
          ))}
          <i className={s.vao} aria-hidden="true" />
          <div className={s.cursor} aria-hidden="true">
            <p>
              <strong ref={leitura}>0 m</strong>
              {PARADAS[parada].legenda}
            </p>
          </div>
        </nav>
      </div>
    </section>
  );
}
