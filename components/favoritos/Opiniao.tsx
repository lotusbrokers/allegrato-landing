'use client';

/** Os controles de quem opina sobre um imóvel: notas, gostei ou não, comentário. */

import { useRef } from 'react';
import { ESCALA, escreverMedia, MAXIMO_DO_COMENTARIO, mediaDasNotas, TOPICOS, type Opiniao, type Resposta } from '@/lib/favoritos/regras';
import s from './lista.module.css';

/** Com mais imóveis que isso, as notas começam fechadas, para a lista não ficar longa demais. */
export const MAXIMO_DE_NOTAS_ABERTAS = 4;

const PAUSA_DE_QUEM_DIGITA_MS = 700;

type Controle = {
  codigo: string;
  opiniao?: Opiniao;
  /** O `responder` de useOpinioes. */
  aoResponder: (codigo: string, resposta: Resposta) => void;
};

/** Tocar de novo na mesma nota apaga a nota. A média conta só os tópicos com nota. */
export function Notas({ codigo, opiniao, aberta, aoResponder }: Controle & { aberta: boolean }) {
  const media = mediaDasNotas(opiniao);
  return (
    <details className={s.notas} open={aberta}>
      <summary>
        Suas notas, de 0 a 5 <span className={s.media}>{media === null ? '–' : escreverMedia(media)}</span>
      </summary>
      {TOPICOS.map(([topico, rotulo]) => (
        <div key={topico} className={s.topico}>
          {rotulo}
          <div className={s.escala}>
            {ESCALA.map((nota) => {
              const dada = opiniao?.notas?.[topico] === nota;
              return (
                <button
                  key={nota}
                  type="button"
                  aria-label={`${rotulo}: nota ${nota}`}
                  aria-pressed={dada}
                  onClick={() => aoResponder(codigo, { notas: { [topico]: dada ? null : nota } })}
                >
                  {nota}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </details>
  );
}

export function Voto({ codigo, opiniao, aoResponder }: Controle) {
  const botao = (gostou: boolean, texto: string) => {
    const marcado = opiniao?.gostou === gostou;
    return (
      <button type="button" aria-pressed={marcado} onClick={() => aoResponder(codigo, { gostou: marcado ? null : gostou })}>
        {texto}
      </button>
    );
  };
  return (
    <div className={s.voto}>
      {botao(true, '👍 Gostei')}
      {botao(false, '👎 Não gostei')}
    </div>
  );
}

/** Guarda sozinho quando a pessoa para de digitar. `aoDigitar` é o `mostrar` de useOpinioes. */
export function Comentario({ codigo, opiniao, aoDigitar, aoResponder }: Controle & { aoDigitar: Controle['aoResponder'] }) {
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <textarea
      className={s.comentario}
      aria-label={`Comentário sobre o ${codigo}`}
      placeholder="Quer comentar?"
      rows={2}
      maxLength={MAXIMO_DO_COMENTARIO}
      defaultValue={opiniao?.comentario}
      onChange={(e) => {
        const resposta = { comentario: e.target.value };
        aoDigitar(codigo, resposta);
        clearTimeout(relogio.current);
        relogio.current = setTimeout(() => aoResponder(codigo, resposta), PAUSA_DE_QUEM_DIGITA_MS);
      }}
    />
  );
}
