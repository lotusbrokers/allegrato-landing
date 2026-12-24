'use client';

/**
 * A linha da Serra do Japi, que atravessa a página do Terrace: fecha a abertura
 * em desenho, traça a panorâmica, separa as partes escuras e reaparece na piscina
 * e no bar, sempre em cima da serra que está na própria foto (terrace-contornos.ts).
 */

import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { PANORAMA, type Contorno } from './terrace-contornos';
import s from './TerraceSerra.module.css';
import { useEntrada } from './useEntrada';

/** A linha se desenha da esquerda para a direita quando a pessoa chega nela. */
function useTraco() {
  const { ref, esperando } = useEntrada<HTMLDivElement>();
  return { ref, traco: esperando ? `${s.traco} ${s.esperando}` : s.traco };
}

function Linha({ contorno }: { contorno: Contorno }) {
  return (
    <svg
      className={s.linha}
      viewBox={`0 0 ${contorno.largura} ${contorno.altura}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <path d={contorno.linha} />
    </svg>
  );
}

/** O perfil da serra em desenho, da cor do fundo escuro que vem embaixo dele. */
function Silhueta() {
  return (
    <>
      <svg viewBox="0 88 1100 365" preserveAspectRatio="none">
        <path d={`${PANORAMA.linha}V453H0Z`} />
      </svg>
      <svg className={s.perfil} viewBox="0 88 1100 365" preserveAspectRatio="none">
        <path d={PANORAMA.linha} />
      </svg>
    </>
  );
}

/** Fecha a abertura, no lugar que a página der. A linha se desenha assim que ela abre. */
export function HorizonteDaAbertura() {
  return (
    <div className={`${s.silhueta} ${s.abertura}`} aria-hidden="true">
      <Silhueta />
    </div>
  );
}

/** Em cima de uma parte escura: a parte clara de antes termina na serra. */
export function DivisaDaSerra() {
  const { ref, traco } = useTraco();
  return (
    <div ref={ref} className={`${s.silhueta} ${s.divisa} ${traco}`} aria-hidden="true">
      <Silhueta />
    </div>
  );
}

/** Longe: a panorâmica de ponta a ponta. A paisagem aparece atrás da linha. */
export function PaisagemDaSerra() {
  const { ref, traco } = useTraco();
  return (
    <figure className={s.paisagem}>
      <div ref={ref} className={`${s.quadro} ${traco}`}>
        <div className={s.passeio}>
          <img
            {...imagemOtimizada('/terrace-serra-do-japi/midia/044d729e6e710162.webp')}
            sizes="(max-width: 640px) 850px, 100vw"
            width={PANORAMA.largura}
            height={PANORAMA.altura}
            loading="lazy"
            alt="Vista aérea da Serra do Japi, exuberante remanescente de Mata Atlântica no interior de São Paulo"
          />
          <Linha contorno={PANORAMA} />
        </div>
      </div>
      <figcaption>Serra do Japi, remanescente de Mata Atlântica · Imagem ilustrativa</figcaption>
    </figure>
  );
}

/**
 * Perto: a linha por cima de uma foto da página. Vai dentro da mesma caixa da
 * foto, que precisa estar em object-fit: cover e centralizada.
 */
export function LinhaDaSerra({ contorno }: { contorno: Contorno }) {
  const { ref, traco } = useTraco();
  return (
    <div ref={ref} className={`${s.sobreAFoto} ${traco}`}>
      <Linha contorno={contorno} />
    </div>
  );
}
