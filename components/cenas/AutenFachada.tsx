'use client';

/**
 * A fachada do Auten de dia e de noite: a cena que dá o tom da página.
 *
 * As duas perspectivas foram feitas de ângulos diferentes. Por isso a troca é
 * uma mudança de cena, com a noite entrando pelo alto do céu, e não a mesma foto
 * escurecendo. Quem manda na imagem é a variável --auten-noite (0 dia, 1 noite).
 *
 *  - FachadaDaAbertura: anoitece uma vez, sozinha, e deixa o controle na tela;
 *  - FachadaNaMao: a pessoa leva a luz do dia para a noite;
 *  - FachadaAcesa: a torre à noite, que acende quando o convite final aparece.
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { aoEntrarNaTela, menosMovimento } from '@/lib/movimento';
import s from './AutenFachada.module.css';

const DIA = '/auten-jundiai/midia/b6c5a93f8211fcfb.webp';
const NOITE = '/auten-jundiai/midia/9a891ec909b416e8.webp';
const ALT_DIA = 'Fachada do Auten Jundiaí de dia, com as duas torres e brises de madeira';
const ALT_NOITE = 'Fachada do Auten Jundiaí à noite, iluminada, com o paisagismo e a entrada social';

/** Tempo de dia claro antes de anoitecer, contado da foto da noite pronta. */
const PAUSA_ANTES_DE_ANOITECER = 1400;

const luz = (noite: number) => ({ '--auten-noite': noite }) as CSSProperties;

function Sol() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </svg>
  );
}

function Lua() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
      <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7Z" />
    </svg>
  );
}

export function FachadaDaAbertura() {
  const [noite, setNoite] = useState(false);
  // A foto da noite só é pedida depois que a página carregou: a do dia é a
  // imagem principal da primeira tela e não divide a conexão com ela.
  const [pedirNoite, setPedirNoite] = useState(false);
  const espera = useRef(0);
  const escolheu = useRef(false);

  useEffect(() => {
    const pedir = () => setPedirNoite(true);
    if (document.readyState === 'complete') pedir();
    else window.addEventListener('load', pedir);
    return () => {
      window.removeEventListener('load', pedir);
      window.clearTimeout(espera.current);
    };
  }, []);

  const noitePronta = () => {
    if (escolheu.current || menosMovimento()) return;
    espera.current = window.setTimeout(() => setNoite(true), PAUSA_ANTES_DE_ANOITECER);
  };
  const escolher = (querNoite: boolean) => {
    escolheu.current = true;
    window.clearTimeout(espera.current);
    setPedirNoite(true);
    setNoite(querNoite);
  };

  return (
    <>
      <div className={s.cena} style={luz(noite ? 1 : 0)}>
        <div className={s.torre}>
          <img
            className={s.foto}
            {...imagemOtimizada(DIA)}
            sizes="(max-width: 860px) 100vw, 62vw"
            alt={ALT_DIA}
            fetchPriority="high"
          />
          <div className={s.poente} />
          {pedirNoite && (
            <img
              className={`${s.foto} ${s.noite}`}
              {...imagemOtimizada(NOITE)}
              sizes="(max-width: 860px) 100vw, 62vw"
              alt={ALT_NOITE}
              onLoad={noitePronta}
            />
          )}
        </div>
        <div className={s.sombra} />
      </div>
      <div className={s.controle} role="group" aria-label="Luz da fachada">
        <button type="button" aria-pressed={!noite} onClick={() => escolher(false)}>
          <Sol />
          Dia
        </button>
        <button type="button" aria-pressed={noite} onClick={() => escolher(true)}>
          <Lua />
          Noite
        </button>
      </div>
    </>
  );
}

export type FotoAmpliavel = { src: string; alt?: string; cap?: string };

/** `aoAmpliar` abre o visor de fotos da página com as duas vistas. */
export function FachadaNaMao({ aoAmpliar }: { aoAmpliar: (fotos: FotoAmpliavel[], indice: number) => void }) {
  const [noite, setNoite] = useState(0);
  const momento = noite < 30 ? 'Dia' : noite < 70 ? 'Fim de tarde' : 'Noite';

  return (
    <div className={s.quadro} style={luz(noite / 100)}>
      <button
        type="button"
        className={s.ampliar}
        aria-label="Ampliar a fachada"
        onClick={() =>
          aoAmpliar(
            [
              { src: DIA, alt: ALT_DIA, cap: 'Perspectiva ilustrada da fachada, de dia' },
              { src: NOITE, alt: ALT_NOITE, cap: 'Perspectiva ilustrada da fachada, à noite' },
            ],
            noite < 50 ? 0 : 1,
          )
        }
      >
        <img className={s.foto} {...imagemOtimizada(DIA)} sizes="(max-width: 1024px) 90vw, 560px" alt={ALT_DIA} loading="lazy" />
        <span className={s.poente} />
        <img
          className={`${s.foto} ${s.noite}`}
          {...imagemOtimizada(NOITE)}
          sizes="(max-width: 1024px) 90vw, 560px"
          alt={ALT_NOITE}
          loading="lazy"
        />
      </button>
      <div className={s.regua}>
        <Sol />
        <input
          type="range"
          min={0}
          max={100}
          value={noite}
          onChange={(e) => setNoite(Number(e.target.value))}
          aria-label="Luz da fachada, do dia para a noite"
          aria-valuetext={momento}
        />
        <Lua />
      </div>
      <p className={s.legenda}>Arraste para anoitecer · Perspectiva ilustrada</p>
    </div>
  );
}

export function FachadaAcesa() {
  const ref = useRef<HTMLDivElement>(null);
  const [acesa, setAcesa] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    return aoEntrarNaTela(ref.current, () => setAcesa(true), 0.3);
  }, []);

  return (
    <div ref={ref} className={`${s.cena} ${s.cenaFinal}`} style={luz(1)}>
      <div className={s.torre}>
        <img
          className={s.foto}
          {...imagemOtimizada(NOITE)}
          sizes="(max-width: 1024px) 100vw, 60vw"
          alt={ALT_NOITE}
          loading="lazy"
        />
        <div className={`${s.apagada} ${acesa ? s.acendeu : ''}`} />
      </div>
      <div className={s.sombra} />
    </div>
  );
}
