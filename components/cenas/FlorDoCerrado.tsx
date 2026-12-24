import type { CSSProperties } from 'react';

/**
 * A flor do logotipo do Gran Ville, desenhada por partes para poder abrir: quatro
 * desenhos, cada um repetido em oito direções. Vai dentro de um <svg>, com o centro
 * em 0,0 e raio 100. Cada parte leva `data-parte` (para a cor) e `--i` (a vez dela).
 */
const PARTES = [
  { parte: 'petala', giro: 0, d: 'M0 -100L12.6 -74.2L0 -56.7L-12.6 -74.2Z' },
  { parte: 'ponta', giro: 22.5, d: 'M0 -100L7.7 -76.3L0 -68.9L-7.7 -76.3Z' },
  { parte: 'meio', giro: 22.5, d: 'M0 -56.4L10.7 -45.2L0 -37.6L-10.7 -45.2Z' },
  { parte: 'miolo', giro: 0, d: 'M0 -40.8L5.6 -31.3L0 -30.1L-5.6 -31.3Z' },
];
const DIRECOES = [0, 1, 2, 3, 4, 5, 6, 7];

/** O vazio no meio da flor, no contorno do miolo e das peças do meio. */
export const VAZIO_DA_FLOR =
  'M0 -29.5L14.2 -34.2L20.9 -20.9L34.2 -14.2L29.5 0L34.2 14.2L20.9 20.9L14.2 34.2L0 29.5L-14.2 34.2L-20.9 20.9L-34.2 14.2L-29.5 0L-34.2 -14.2L-20.9 -20.9L-14.2 -34.2Z';

export default function FlorDoCerrado() {
  return PARTES.map(({ parte, giro, d }) =>
    DIRECOES.map((i) => (
      <g key={parte + i} transform={`rotate(${giro + i * 45})`}>
        <path d={d} data-parte={parte} style={{ '--i': i } as CSSProperties} />
      </g>
    )),
  );
}
