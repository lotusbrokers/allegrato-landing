/**
 * A abertura do Gran Ville: a flor dourada da placa se abre, pétala por pétala, e
 * vira a janela por onde se vê a portaria. Só CSS: começa antes do JavaScript, e com
 * menos movimento a foto já aparece aberta. Título e botões ficam parados desde o
 * primeiro instante.
 */

import type { ReactNode } from 'react';
import { imagemOtimizada, LARGURAS_CAPA_EM_TELA_CHEIA } from '@/lib/imagem-otimizada';
import FlorDoCerrado, { VAZIO_DA_FLOR } from './FlorDoCerrado';
import s from './GranVilleAbertura.module.css';

const PORTARIA = '/gran-ville-santo-angelo/midia/820ace37c355f079.webp';
/**
 * A portaria recortada em pé, com a flor no meio: é o que cabe na tela do celular,
 * com menos peso. O mesmo @media, com a posição do recorte, está em
 * GranVilleAbertura.module.css.
 */
const PORTARIA_EM_PE = {
  media: '(max-width: 480px) and (orientation: portrait)',
  srcSet: imagemOtimizada('/gran-ville-santo-angelo/midia/portaria-em-pe.webp', [640, 1080]).srcSet,
  sizes: '80vw',
};
/** A mesma foto com 28 px: é o que a flor mostra quando a foto ainda não chegou. */
const BORRAO =
  'data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAABQBACdASocAA4APu1kqU2ppaOiMAgBMB2JYwC7ACHciAhyXJuurEc1k1oAAPuk352d3Dqt2Ut0aiX8efmfzB/F+d7v6PD18YgCalRm5fq6e45tkACfM5bGKXmwVxx6aR/L+0V/lQ8Txtpkg3EfqpyCeicgjUCUS33Nbp0Fb+gHYq4sXJwiE0cw4gAAAA==';

export default function GranVilleAbertura({ children }: { children: ReactNode }) {
  return (
    <section className={s.abertura} id="inicio">
      <div className={`${s.caixa} ${s.foto}`} style={{ backgroundImage: `url(${BORRAO})` }}>
        <picture>
          <source {...PORTARIA_EM_PE} />
          <img
            {...imagemOtimizada(PORTARIA, LARGURAS_CAPA_EM_TELA_CHEIA)}
            sizes="100vw"
            width={1600}
            height={801}
            alt="Perspectiva ilustrada da portaria do Gran Ville Santo Angelo"
            fetchPriority="high"
          />
        </picture>
      </div>
      {/* Nas medidas da foto, para a flor nascer em cima da flor da placa. */}
      <svg className={`${s.caixa} ${s.flor}`} viewBox="0 0 1600 801" aria-hidden="true">
        <g transform="translate(1027 340)">
          <g className={s.passa}>
            <path className={s.veu} fillRule="evenodd" d={`M-2000 -2000H2000V2000H-2000Z${VAZIO_DA_FLOR}`} />
            <FlorDoCerrado />
          </g>
        </g>
      </svg>
      {children}
    </section>
  );
}
