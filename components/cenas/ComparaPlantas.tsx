'use client';

/**
 * Duas opções da mesma planta, uma em cima da outra. À esquerda do divisor fica
 * a opção A, à direita a B: arrastar mostra o que muda de uma para a outra. Quando
 * o corte muda por fora (um botão da página), o divisor desliza até ele.
 *
 * Tocar no desenho amplia, como em toda planta do site (LightboxPlantas).
 */

import { useState, type CSSProperties, type Ref } from 'react';
import { fotoDaLanding } from '@/lib/imagem-otimizada';
import s from './ComparaPlantas.module.css';

export type DesenhoDaPlanta = { src: string; largura: number; altura: number; alt: string };

/**
 * Onde a opção B cai exatamente em cima da A, em % do tamanho da A. Os arquivos
 * têm margens diferentes: a medida é feita comparando as paredes dos dois.
 */
export type Encaixe = { largura: number; esquerda: number; topo: number };

export default function ComparaPlantas({
  a,
  b,
  encaixe = { largura: 100, esquerda: 0, topo: 0 },
  corte,
  rotulo,
  etiquetas = ['A', 'B'],
  aoArrastar,
  ref,
}: {
  a: DesenhoDaPlanta;
  b: DesenhoDaPlanta;
  encaixe?: Encaixe;
  /** Posição do divisor: 100 mostra só a opção A, 0 só a B. */
  corte: number;
  rotulo: string;
  /** Os nomes das duas opções, escritos dos lados do divisor. */
  etiquetas?: [string, string];
  aoArrastar: (corte: number) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  const [arrastando, setArrastando] = useState(false);

  return (
    <div
      ref={ref}
      className={arrastando ? s.palco : `${s.palco} ${s.suave}`}
      style={{ '--compara-corte': corte } as CSSProperties}
    >
      <div className={s.desenhos}>
        <img {...fotoDaLanding(a.src)} width={a.largura} height={a.altura} alt={a.alt} loading="lazy" />
        <div className={s.porCima}>
          <img
            {...fotoDaLanding(b.src)}
            width={b.largura}
            height={b.altura}
            alt={b.alt}
            loading="lazy"
            style={{ width: `${encaixe.largura}%`, left: `${encaixe.esquerda}%`, top: `${encaixe.topo}%` }}
          />
        </div>
        <div className={s.divisor} aria-hidden="true">
          <span>{etiquetas[0]}</span>
          <i />
          <span>{etiquetas[1]}</span>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={corte}
        onChange={(e) => aoArrastar(Number(e.target.value))}
        onPointerDown={() => setArrastando(true)}
        onPointerUp={() => setArrastando(false)}
        onPointerCancel={() => setArrastando(false)}
        aria-label={rotulo}
        aria-valuetext={corte >= 50 ? a.alt : b.alt}
      />
    </div>
  );
}
