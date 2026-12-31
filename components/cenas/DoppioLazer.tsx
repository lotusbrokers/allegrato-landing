'use client';

/**
 * O lazer do Doppio: a faixa com os ambientes, que anda junto com a rolagem, e
 * as fotos, que crescem da galeria até a tela.
 */

import { useRef } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { useVisorDeFotos } from './VisorDeFotos';
import s from './DoppioLazer.module.css';

const PASTA = '/doppio-jundiai/';

/** `grande` ocupa quatro casas da grade e `larga` duas: assim a última linha fecha inteira. */
const AMBIENTES = [
  { src: `${PASTA}a003.jpg`, titulo: 'Piscina', alt: 'Piscina coberta', grande: true },
  { src: `${PASTA}midia/269226ec6b731f08.webp`, titulo: 'Salão de Festas', alt: 'Salão de festas' },
  { src: `${PASTA}midia/d8a38c4a5b83c65e.webp`, titulo: 'Espaço Gourmet', alt: 'Espaço gourmet' },
  { src: `${PASTA}midia/4bcc1a719b1f3c05.webp`, titulo: 'Fitness · TechnoGym', alt: 'Fitness TechnoGym', grande: true },
  { src: `${PASTA}a012.jpg`, titulo: 'SPA · Massagem', alt: 'Espaço massagem e spa' },
  { src: `${PASTA}a004.jpg`, titulo: 'Sauna Úmida', alt: 'Sauna úmida' },
  { src: `${PASTA}a011.jpg`, titulo: 'Club House', alt: 'Club House com piscina', grande: true },
  { src: `${PASTA}a007.jpg`, titulo: 'Beauty Care', alt: 'Beauty care' },
  { src: `${PASTA}a001.jpg`, titulo: 'Hall Social', alt: 'Hall social' },
  { src: `${PASTA}a008.jpg`, titulo: 'Espaço Yoga', alt: 'Espaço yoga', larga: true },
  { src: `${PASTA}a006.jpg`, titulo: 'Salão de Jogos', alt: 'Salão de jogos', larga: true },
  { src: `${PASTA}a014.jpg`, titulo: 'Mini Mercado', alt: 'Mini mercado', larga: true },
];

const NA_FAIXA = [
  'Piscina', 'Spa', 'Sauna', 'Fitness', 'Club House', 'Espaço Gourmet', 'Salão de Festas', 'Yoga', 'Beauty Care',
  'Brinquedoteca', 'Pet Place', 'Mini Mercado',
];

export default function DoppioLazer() {
  const galeria = useRef<HTMLDivElement>(null);
  const { abrir, visor } = useVisorDeFotos(AMBIENTES, 'Fotos do lazer do Doppio Jundiaí', (i) =>
    galeria.current?.querySelectorAll<HTMLElement>('.tile img')[i],
  );

  return (
    <>
      <div className={s.faixa}>
        <ul>
          {NA_FAIXA.map((nome) => (
            <li key={nome}>{nome}</li>
          ))}
        </ul>
      </div>
      <div className="container">
        <div ref={galeria} className="gal">
          {AMBIENTES.map(({ src, titulo, alt, grande, larga }, i) => (
            <button
              key={src}
              type="button"
              className={`tile${grande ? ' big' : ''}${larga ? ' larga' : ''}`}
              data-surge=""
              onClick={() => abrir(i)}
            >
              <img
                {...imagemOtimizada(src, [640, 828, 1080])}
                sizes={grande || larga ? '(max-width: 980px) 87vw, 600px' : '(max-width: 980px) 50vw, 300px'}
                alt={alt}
                loading="lazy"
              />
              <span className="cap">
                {titulo}
                <span className="plus" aria-hidden="true">
                  +
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {visor}
    </>
  );
}
