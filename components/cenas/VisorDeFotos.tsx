'use client';

/**
 * Visor das galerias: a miniatura cresce até a tela e volta para o lugar.
 *
 * É o <dialog> do navegador, que já cuida do Esc, do foco e do que fica atrás.
 * Setas, botões e arrasto no celular trocam a foto. Onde o navegador não anima a
 * passagem (View Transitions), ou com menos movimento, o visor só abre.
 */

import { useRef, useState, type KeyboardEvent, type ReactNode, type TouchEvent } from 'react';
import { flushSync } from 'react-dom';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { menosMovimento } from '@/lib/movimento';
import s from './VisorDeFotos.module.css';

type FotoDoVisor = { src: string; alt: string; titulo: string };

/** Nome da foto que faz a passagem; o do visor está em VisorDeFotos.module.css. */
const PASSAGEM = 'foto-do-visor';
const ARRASTO_MINIMO = 40;

/** `miniatura` devolve a foto da galeria de onde o visor sai e para onde volta. */
export function useVisorDeFotos(
  fotos: FotoDoVisor[],
  rotulo: string,
  miniatura: (indice: number) => HTMLElement | null | undefined,
): { abrir: (indice: number) => void; visor: ReactNode } {
  const dialogo = useRef<HTMLDialogElement>(null);
  const inicioDoToque = useRef(0);
  const [escolhida, setEscolhida] = useState(0);
  // Com o visor fechado a lista pode encolher (o filtro do clube).
  const atual = Math.min(escolhida, fotos.length - 1);

  const comPassagem = (de: HTMLElement | null | undefined, para: HTMLElement | null | undefined, mudar: () => void) => {
    if (!document.startViewTransition || menosMovimento()) return mudar();
    if (de) de.style.viewTransitionName = PASSAGEM;
    const passagem = document.startViewTransition(() => {
      if (de) de.style.viewTransitionName = '';
      mudar();
      if (para) para.style.viewTransitionName = PASSAGEM;
    });
    passagem.finished.finally(() => {
      if (para) para.style.viewTransitionName = '';
    });
  };

  const abrir = (indice: number) =>
    comPassagem(miniatura(indice), null, () => {
      flushSync(() => setEscolhida(indice));
      dialogo.current?.showModal();
    });
  const fechar = () => comPassagem(null, miniatura(atual), () => dialogo.current?.close());
  const passar = (passos: number) => setEscolhida((atual + passos + fotos.length) % fotos.length);

  const aoTeclar = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') passar(1);
    if (e.key === 'ArrowLeft') passar(-1);
  };
  const aoSoltar = (e: TouchEvent) => {
    const andou = e.changedTouches[0].clientX - inicioDoToque.current;
    if (Math.abs(andou) > ARRASTO_MINIMO) passar(andou < 0 ? 1 : -1);
  };

  const foto = fotos[atual];
  const visor = (
    <dialog
      ref={dialogo}
      className={s.visor}
      aria-label={rotulo}
      onKeyDown={aoTeclar}
      onTouchStart={(e) => {
        inicioDoToque.current = e.touches[0].clientX;
      }}
      onTouchEnd={aoSoltar}
      onCancel={(e) => {
        e.preventDefault();
        fechar();
      }}
    >
      {/* Recebe o foco de quem clica na foto, para as setas continuarem valendo. */}
      <figure className={s.quadro} tabIndex={-1} onClick={(e) => e.target === e.currentTarget && fechar()}>
        <img {...imagemOtimizada(foto.src)} sizes="100vw" alt={foto.alt} loading="lazy" />
        <figcaption>
          {foto.titulo}
          <span>
            {atual + 1} de {fotos.length}
          </span>
        </figcaption>
      </figure>
      <button type="button" className={`${s.botao} ${s.fechar}`} onClick={fechar} aria-label="Fechar">
        <Icone d="M6 6l12 12M18 6L6 18" />
      </button>
      <button type="button" className={`${s.botao} ${s.anterior}`} onClick={() => passar(-1)} aria-label="Foto anterior">
        <Icone d="M15 5l-7 7 7 7" />
      </button>
      <button type="button" className={`${s.botao} ${s.proxima}`} onClick={() => passar(1)} aria-label="Próxima foto">
        <Icone d="M9 5l7 7-7 7" />
      </button>
    </dialog>
  );

  return { abrir, visor };
}

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
