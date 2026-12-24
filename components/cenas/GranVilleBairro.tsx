'use client';

/**
 * O bairro visto de cima para dentro: o terreno inteiro, a mata, o córrego, as
 * portarias, o clube e o esporte. O mapa fica parado e a câmera vai a cada lugar
 * conforme a pessoa rola; no celular, conforme ela passa os cartões de lado. A mesma
 * janela em flor que abre a página acende o lugar da vez.
 *
 * O desenho não traz os números da legenda da implantação. Só ganham ponto no mapa
 * os lugares que se reconhecem nele: portarias, piscina, quadras, campo, areia,
 * córrego e mata.
 */

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { menosMovimento } from '@/lib/movimento';
import FlorDoCerrado, { VAZIO_DA_FLOR } from './FlorDoCerrado';
import s from './GranVilleBairro.module.css';
import GranVilleMapa, { noMapa, type Camera } from './GranVilleMapa';
import { useVisorDeFotos } from './VisorDeFotos';

const MIDIA = '/gran-ville-santo-angelo/midia';

const FOTOS = {
  mata: { src: `${MIDIA}/3d954a51b8bdf990.webp`, titulo: 'Mata Atlântica preservada', alt: 'Caminho na Mata Atlântica preservada do empreendimento' },
  corrego: { src: `${MIDIA}/e3378df44c8886bc.webp`, titulo: 'Revitalização do córrego', alt: 'Revitalização do córrego e suas margens' },
  caminhos: { src: `${MIDIA}/230de2ad9a08ea29.webp`, titulo: 'Caminhos de passeio', alt: 'Caminhos de passeio com paisagismo de espécies nativas' },
  portaria: { src: `${MIDIA}/820ace37c355f079.webp`, titulo: 'Portaria', alt: 'Perspectiva ilustrada da portaria' },
  academia: { src: `${MIDIA}/1bfd1c742ffa3864.webp`, titulo: 'Academia', alt: 'Perspectiva ilustrada da academia completa' },
  spa: { src: `${MIDIA}/f62f353a896a3fb9.webp`, titulo: 'SPA', alt: 'Perspectiva ilustrada do spa' },
  piscina: { src: `${MIDIA}/4e4280d61cf824c8.webp`, titulo: 'Piscina', alt: 'Perspectiva ilustrada da piscina do clube privativo' },
  festas: { src: `${MIDIA}/e6758f834dda0091.webp`, titulo: 'Salão de festas', alt: 'Perspectiva ilustrada do salão de festas' },
  ludico: { src: `${MIDIA}/0ed41a6b54ac71ef.webp`, titulo: 'Complexo lúdico contemplativo', alt: 'Perspectiva ilustrada do playground' },
  quadra: { src: `${MIDIA}/b93b8fd0068da17b.webp`, titulo: 'Quadras poliesportivas', alt: 'Quadra poliesportiva' },
  campo: { src: `${MIDIA}/d0af01f9c778ac72.webp`, titulo: 'Campo de futebol society', alt: 'Campo de futebol society com grama sintética' },
  areia: { src: `${MIDIA}/6fc4114ca725a577.webp`, titulo: 'Quadras de areia', alt: 'Quadras de areia para beach tennis e volley' },
  complexo: { src: `${MIDIA}/cef3be36fbbf3b1c.webp`, titulo: 'Complexo esportivo', alt: 'Vista aérea do complexo esportivo' },
};
type Foto = keyof typeof FOTOS;
const ORDEM = Object.keys(FOTOS) as Foto[];

const CAMERAS = {
  terreno: { x: 897, y: 652, zoom: 1 },
  mata: { x: 1230, y: 1010, zoom: 1.7 },
  corrego: { x: 975, y: 640, zoom: 1.35 },
  portarias: { x: 666, y: 392, zoom: 2.4 },
  clube: { x: 1150, y: 678, zoom: 2.2 },
  esporte: { x: 960, y: 522, zoom: 2 },
} satisfies Record<string, Camera>;
type Parada = keyof typeof CAMERAS;
const PARADAS = Object.keys(CAMERAS) as Parada[];

/** Onde a janela em flor se abre, e até que distância do centro. */
const JANELAS: Partial<Record<Parada, { x: number; y: number; raio: number }>> = {
  portarias: { x: 666, y: 392, raio: 128 },
  clube: { x: 1153, y: 678, raio: 112 },
  esporte: { x: 960, y: 522, raio: 190 },
};

const PONTOS: { parada: Parada; nome: string; x: number; y: number; foto: Foto }[] = [
  { parada: 'mata', nome: 'Mata Atlântica', x: 1290, y: 1000, foto: 'mata' },
  { parada: 'corrego', nome: 'Córrego', x: 962, y: 478, foto: 'corrego' },
  { parada: 'portarias', nome: 'Portaria', x: 606, y: 418, foto: 'portaria' },
  { parada: 'portarias', nome: 'Portaria', x: 725, y: 360, foto: 'portaria' },
  { parada: 'clube', nome: 'Piscina', x: 1156, y: 722, foto: 'piscina' },
  { parada: 'esporte', nome: 'Quadra poliesportiva', x: 873, y: 545, foto: 'quadra' },
  { parada: 'esporte', nome: 'Quadras de areia', x: 1043, y: 475, foto: 'areia' },
  { parada: 'esporte', nome: 'Campo de futebol', x: 1062, y: 540, foto: 'campo' },
];

const ESPORTES: { foto: Foto; detalhe: string; camera: Camera }[] = [
  { foto: 'quadra', detalhe: '2 unidades', camera: { x: 596, y: 617, zoom: 1.3 } },
  { foto: 'campo', detalhe: 'Grama sintética', camera: { x: 1062, y: 540, zoom: 2.8 } },
  { foto: 'areia', detalhe: '2 unidades', camera: { x: 1043, y: 475, zoom: 2.8 } },
  { foto: 'complexo', detalhe: 'Beach tennis e volley', camera: CAMERAS.esporte },
];

/** Os itens da legenda do material. Os dois sem foto levam a flor do símbolo. */
const LEGENDA: { nome: string; foto?: Foto }[] = [
  { nome: 'Portaria', foto: 'portaria' },
  { nome: 'Academia', foto: 'academia' },
  { nome: 'Vestiário' },
  { nome: 'SPA', foto: 'spa' },
  { nome: 'Piscina', foto: 'piscina' },
  { nome: 'Complexo recreativo' },
  { nome: 'Complexo esportivo + pet place', foto: 'complexo' },
  { nome: 'Quadra poliesportiva', foto: 'quadra' },
  { nome: 'Quadra de beach tennis / volley', foto: 'areia' },
  { nome: 'Salão de festas', foto: 'festas' },
  { nome: 'Complexo lúdico contemplativo', foto: 'ludico' },
];

const MATA =
  'M1047 755L1145 757L1471 790L1590 1190L975 1297L855 1143L858 1090L960 1047L1022 1000L1047 900Z';
const CORREGO =
  'M850 178L872 222L913 275L930 297L950 355L960 420L959 495L965 530L978 570L1010 605L1070 665L1100 715L1100 735L1094 765L1099 900L1083 985L1052 1038L1010 1065L905 1118L855 1143';
/** Cobre o desenho inteiro; o que vem depois dele vira o buraco por onde se vê. */
const VEU = 'M-3000 -3000H5000V5000H-3000Z';

export default function GranVilleBairro({ aoPedir }: { aoPedir: (oQue: string) => void }) {
  const paradas = useRef<HTMLDivElement>(null);
  const mapa = useRef<HTMLImageElement>(null);
  const clicada = useRef<{ foto: Foto; miniatura: HTMLElement | null }>(undefined);
  const [atual, setAtual] = useState<Parada>('terreno');
  /** Um dos esportes, enquanto a pessoa aponta para ele. */
  const [deperto, setDeperto] = useState<Camera>();

  const { abrir, visor } = useVisorDeFotos(
    ORDEM.map((foto) => FOTOS[foto]),
    'Fotos do bairro',
    (i) => (clicada.current?.foto === ORDEM[i] ? clicada.current.miniatura : null),
  );
  const ver = (foto: Foto) => (e: MouseEvent<HTMLElement>) => {
    clicada.current = { foto, miniatura: e.currentTarget.querySelector('img') };
    abrir(ORDEM.indexOf(foto));
  };

  // A parada da vez é a que passa pelo meio da tela; no celular, a que está no
  // meio da tira.
  useEffect(() => {
    const tira = paradas.current;
    if (!tira) return;
    const celular = window.matchMedia('(max-width: 900px)');
    let observador: IntersectionObserver;
    const observar = () => {
      observador?.disconnect();
      observador = new IntersectionObserver(
        (entradas) => {
          const noMeio = entradas.find((entrada) => entrada.isIntersecting);
          if (!noMeio) return;
          setAtual((noMeio.target as HTMLElement).dataset.parada as Parada);
          setDeperto(undefined);
        },
        celular.matches ? { root: tira, rootMargin: '0px -49%' } : { rootMargin: '-49% 0px' },
      );
      for (const parada of tira.children) observador.observe(parada);
    };
    observar();
    celular.addEventListener('change', observar);
    return () => {
      observador.disconnect();
      celular.removeEventListener('change', observar);
    };
  }, []);

  /** No celular, os botões ao lado do contador fazem o mesmo que passar o dedo. */
  const passarPara = (parada: Parada) => {
    const tira = paradas.current;
    const cartao = tira?.querySelector<HTMLElement>(`[data-parada=${parada}]`);
    if (!tira || !cartao) return;
    tira.scrollTo({
      left: cartao.offsetLeft - (tira.clientWidth - cartao.offsetWidth) / 2,
      behavior: menosMovimento() ? 'instant' : 'smooth',
    });
  };
  const posicao = PARADAS.indexOf(atual);

  const desenho = (
    <>
      <g className={s.luz} data-acesa={atual === 'mata'}>
        <path className={s.veu} fillRule="evenodd" d={VEU + MATA} />
        <path className={s.contorno} d={MATA} pathLength={1} />
      </g>
      <g className={s.luz} data-acesa={atual === 'corrego'}>
        <path className={s.veu} d={VEU} />
        <path className={s.corrego} d={CORREGO} pathLength={1} />
      </g>
      {Object.entries(JANELAS).map(([parada, { x, y, raio }]) => (
        <g key={parada} className={s.luz} data-acesa={atual === parada && !deperto} transform={`translate(${x} ${y})`}>
          <g className={s.janela} style={{ '--raio': raio / 37 } as CSSProperties}>
            <path className={s.veu} fillRule="evenodd" d={VEU + VAZIO_DA_FLOR} />
            <path className={s.borda} d={VAZIO_DA_FLOR} />
          </g>
        </g>
      ))}
    </>
  );

  return (
    <section className={s.bairro} id="masterplan">
      <div className={s.cena}>
        <div className={s.mapa}>
          <GranVilleMapa ref={mapa} camera={deperto ?? CAMERAS[atual]} alt="Mapa de implantação do Gran Ville Santo Angelo" desenho={desenho}>
            {PONTOS.map(({ parada, nome, x, y, foto }) => (
              <button
                key={`${x}-${y}`}
                type="button"
                className={s.ponto}
                style={noMapa(x, y)}
                data-aceso={parada === atual}
                aria-label={`${nome}: ver a foto`}
                onClick={ver(foto)}
              >
                <span>{nome}</span>
              </button>
            ))}
          </GranVilleMapa>
          {/* As folhas do material, sobre preto: a mistura de luz deixa só elas. */}
          <img
            {...imagemOtimizada('/gran-ville-santo-angelo/a000.jpg', [256, 384, 640])}
            sizes="(max-width: 900px) 34vw, 330px"
            className={s.folhas}
            data-acesas={atual === 'mata'}
            alt=""
            loading="lazy"
          />
          <button type="button" className={s.ampliar} onClick={() => mapa.current?.click()}>
            Ampliar o mapa
          </button>
          <div className={s.passador}>
            <button type="button" aria-label="Lugar anterior" disabled={posicao === 0} onClick={() => passarPara(PARADAS[posicao - 1])}>
              <Seta />
            </button>
            <span>
              {posicao + 1} de {PARADAS.length}
            </span>
            <button type="button" aria-label="Próximo lugar" disabled={posicao === PARADAS.length - 1} onClick={() => passarPara(PARADAS[posicao + 1])}>
              <Seta />
            </button>
          </div>
        </div>

        <div className={s.paradas} ref={paradas}>
          <Cartao parada="terreno">
            <span className="eyebrow">Implantação</span>
            <h2 className="h2">
              Mapa de <span className="realce">implantação</span>
            </h2>
            <p className={s.abre}>
              Um projeto que conecta os espaços e a natureza, valoriza a mobilidade urbana e pensa no dia a dia da
              família. Tudo está perto. E é rápido de chegar.
            </p>
            <ul className={s.legenda} aria-label="O que há no mapa de implantação">
              {LEGENDA.map(({ nome, foto }) => (
                <li key={nome}>
                  {foto ? (
                    <button type="button" onClick={ver(foto)}>
                      <img {...imagemOtimizada(FOTOS[foto].src, [128, 256])} sizes="64px" alt="" loading="lazy" />
                      {nome}
                    </button>
                  ) : (
                    <>
                      <svg viewBox="-160 -160 320 320" aria-hidden="true">
                        <FlorDoCerrado />
                      </svg>
                      {nome}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Cartao>

          <Cartao parada="mata">
            <span className="eyebrow">Paisagismo</span>
            <h2 className="h2">Preserva, valoriza, encanta.</h2>
            <p className={s.abre}>
              O paisagismo apoia-se em boas práticas sustentáveis e ecológicas, com espécies nativas regionais e de
              reserva de Mata Atlântica.
            </p>
            <Miniatura foto="mata" aoVer={ver} />
            <button type="button" className="btn" onClick={() => aoPedir('ver os lotes perto da mata')}>
              Quero ver lotes perto da mata
            </button>
          </Cartao>

          <Cartao parada="corrego">
            <h3 className={s.titulo}>O córrego e suas margens</h3>
            <p>
              Inclui o projeto especial de revitalização do córrego e suas margens, aumentando a biodiversidade local.
            </p>
            <div className={s.par}>
              <Miniatura foto="corrego" aoVer={ver} />
              <Miniatura foto="caminhos" aoVer={ver} />
            </div>
            <ul className={s.praticas}>
              <li>Jardins de chuva</li>
              <li>Passagens de fauna</li>
              <li>Caminhos de passeio</li>
              <li>Calçadas permeáveis</li>
            </ul>
          </Cartao>

          <Cartao parada="portarias">
            <h3 className={s.titulo}>Acesso controlado</h3>
            <p>
              Totalmente murado, com duas portarias, sistema de controle de acesso automatizado e monitoramento por
              CFTV.
            </p>
            <Miniatura foto="portaria" aoVer={ver} />
          </Cartao>

          <Cartao parada="clube">
            <h3 className={s.titulo}>Clube privativo</h3>
            <p>
              Piscinas, academia completa, spa, saunas seca e molhada, salão de festas e quiosques com churrasqueira e
              forno de pizza.
            </p>
            <Miniatura foto="piscina" aoVer={ver} />
            <button type="button" className="btn" onClick={() => aoPedir('ver os lotes perto do clube')}>
              Quero ver lotes perto do clube
            </button>
          </Cartao>

          <Cartao parada="esporte" id="esporte">
            <span className="eyebrow">Complexo esportivo</span>
            <h2 className="h2">
              Para despertar o <span className="realce">atleta</span> que vive em você.
            </h2>
            <div className={s.esportes} onPointerLeave={() => setDeperto(undefined)}>
              {ESPORTES.map(({ foto, detalhe, camera }) => (
                <button
                  key={foto}
                  type="button"
                  onPointerEnter={() => setDeperto(camera)}
                  onFocus={() => setDeperto(camera)}
                  onBlur={() => setDeperto(undefined)}
                  onClick={ver(foto)}
                >
                  <img
                    {...imagemOtimizada(FOTOS[foto].src, [384, 640, 828])}
                    sizes="(max-width: 900px) 40vw, 270px"
                    alt={FOTOS[foto].alt}
                    loading="lazy"
                  />
                  <strong>{FOTOS[foto].titulo}</strong>
                  <small>{detalhe}</small>
                </button>
              ))}
            </div>
          </Cartao>
        </div>
      </div>
      {visor}
    </section>
  );
}

function Cartao({ parada, id, children }: { parada: Parada; id?: string; children: ReactNode }) {
  return (
    <article className={s.parada} id={id} data-parada={parada}>
      {children}
    </article>
  );
}

function Seta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

function Miniatura({ foto, aoVer }: { foto: Foto; aoVer: (foto: Foto) => (e: MouseEvent<HTMLElement>) => void }) {
  const { src, titulo, alt } = FOTOS[foto];
  return (
    <button type="button" className={s.miniatura} onClick={aoVer(foto)}>
      <img {...imagemOtimizada(src, [640, 828, 1080])} sizes="(max-width: 900px) 78vw, 520px" alt={alt} loading="lazy" />
      <span>{titulo}</span>
    </button>
  );
}
