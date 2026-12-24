/**
 * A implantação do Gran Ville vista por uma câmera, que voa quando muda de lugar.
 * Tudo o que vai por cima usa as medidas do desenho, em pixels.
 */

import type { CSSProperties, ReactNode, Ref } from 'react';
import s from './GranVilleMapa.module.css';

const LARGURA = 1700;
const ALTURA = 1304;

/** O ponto do desenho que fica no meio do quadro. No zoom 1 cabe o terreno inteiro. */
export type Camera = { x: number; y: number; zoom: number };

/** Posição de um elemento HTML sobre o desenho. */
export const noMapa = (x: number, y: number): CSSProperties => ({
  left: `${(x / LARGURA) * 100}%`,
  top: `${(y / ALTURA) * 100}%`,
});

export default function GranVilleMapa({
  camera,
  alt = '',
  desenho,
  children,
  ref,
}: {
  camera: Camera;
  alt?: string;
  /** O que se desenha em SVG sobre a implantação. */
  desenho?: ReactNode;
  /** Botões e marcas, colocados com noMapa(). */
  children?: ReactNode;
  ref?: Ref<HTMLImageElement>;
}) {
  const posicao = { '--x': camera.x / LARGURA, '--y': camera.y / ALTURA, '--zoom': camera.zoom } as CSSProperties;

  return (
    <div className={s.quadro}>
      <div className={s.plano} style={posicao}>
        <img
          ref={ref}
          src="/gran-ville-santo-angelo/midia/implantacao-recortada.webp"
          alt={alt}
          width={LARGURA}
          height={ALTURA}
          loading="lazy"
        />
        <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} aria-hidden="true">
          {desenho}
        </svg>
        {children}
      </div>
    </div>
  );
}
