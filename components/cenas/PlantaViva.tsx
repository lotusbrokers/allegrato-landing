'use client';

/**
 * Planta com pontos que abrem o ambiente: tocar na varanda da planta mostra a
 * varanda. Serve às plantas dos apartamentos e à implantação do lazer.
 *
 * Os pontos e a lista de nomes fazem a mesma coisa. No celular a planta fica
 * pequena para o dedo, e a lista é o caminho mais fácil; no teclado e no leitor
 * de tela, só a lista existe.
 */

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { aoEntrarNaTela } from '@/lib/movimento';
import s from './PlantaViva.module.css';

export type Ambiente = {
  nome: string;
  /** Número impresso no desenho, quando ele tem legenda. */
  numero?: number;
  /** Posição na imagem da planta, em % da largura e da altura. */
  x: number;
  y: number;
  texto?: string;
  /** Sem foto do ambiente, a janela amplia aquele pedaço da própria planta. */
  foto?: string;
  alt?: string;
};

export type Planta = {
  src: string;
  largura: number;
  altura: number;
  alt: string;
  legenda: string;
  /** Pedaço da imagem que aparece, em %: a implantação traz título e lista no desenho. */
  recorte?: { x: number; y: number; largura: number; altura: number };
};

const ZOOM_DO_DETALHE = 3.2;
/** Tempo do mouse parado num ponto, em ms, até o ambiente abrir. */
const PAUSA_NO_PONTO = 160;

/** Posição de fundo que põe o ponto no meio da janela, com a planta ampliada. */
function centralizar(posicao: number): string {
  const alinhamento = (posicao * ZOOM_DO_DETALHE - 50) / (ZOOM_DO_DETALHE - 1);
  return `${Math.min(100, Math.max(0, alinhamento))}%`;
}

function medidasDoRecorte({ largura, altura, recorte }: Planta): { moldura: CSSProperties; folha: CSSProperties } {
  const r = recorte ?? { x: 0, y: 0, largura: 100, altura: 100 };
  return {
    moldura: { aspectRatio: `${r.largura * largura} / ${r.altura * altura}` },
    folha: {
      width: `${(100 / r.largura) * 100}%`,
      aspectRatio: `${largura} / ${altura}`,
      left: `${(-r.x / r.largura) * 100}%`,
      top: `${(-r.y / r.altura) * 100}%`,
    },
  };
}

export default function PlantaViva({
  planta,
  ambientes,
  rotuloDaLista,
}: {
  planta: Planta;
  ambientes: Ambiente[];
  rotuloDaLista: string;
}) {
  const [{ atual, anterior }, setEscolha] = useState({ atual: 0, anterior: 0 });
  // Só entram na página as fotos já pedidas: a primeira e as que a pessoa apontou.
  const [pedidas, setPedidas] = useState([0]);
  const [carregadas, setCarregadas] = useState([0]);
  const [chamar, setChamar] = useState(false);
  const moldura = useRef<HTMLDivElement>(null);
  const imagem = useRef<HTMLImageElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const espera = useRef(0);
  useEffect(() => () => window.clearTimeout(espera.current), []);

  // Os pontos piscam duas vezes quando a planta aparece, para dizer que abrem.
  useEffect(() => {
    if (!moldura.current) return;
    return aoEntrarNaTela(moldura.current, () => setChamar(true), 0.6);
  }, []);

  const pronta = (i: number) => !ambientes[i].foto || carregadas.includes(i);
  const pedir = (i: number) => setPedidas((lista) => (lista.includes(i) ? lista : [...lista, i]));
  const abrir = (i: number) => {
    window.clearTimeout(espera.current);
    if (i === atual) return;
    pedir(i);
    setEscolha({ atual: i, anterior: pronta(atual) ? atual : anterior });
    // No celular os nomes correm para o lado: o escolhido vem para a vista.
    const nomes = lista.current;
    const nome = nomes?.children[i];
    if (nomes && nome instanceof HTMLElement) nomes.scrollLeft = nome.offsetLeft - nomes.offsetLeft - 24;
  };
  // O mouse parado num ponto abre o ambiente; só passar por cima não troca a foto.
  const apontar = (evento: PointerEvent, i: number) => {
    pedir(i);
    if (evento.pointerType === 'mouse') espera.current = window.setTimeout(() => abrir(i), PAUSA_NO_PONTO);
  };
  // A foto anterior fica à vista até a nova terminar de carregar e abrir por cima.
  const classeDaFoto = (i: number) => {
    if (i === atual && pronta(i)) return `${s.foto} ${s.atual}`;
    if (i === anterior) return `${s.foto} ${s.anterior}`;
    return s.foto;
  };

  const medidas = medidasDoRecorte(planta);
  const ambiente = ambientes[atual];

  return (
    <div className={s.conjunto} style={{ '--ponto-x': `${ambiente.x}%`, '--ponto-y': `${ambiente.y}%` } as CSSProperties}>
      <div className={s.cartao}>
        <div ref={moldura} className={`${s.moldura} ${chamar ? s.chamar : ''}`} style={medidas.moldura}>
          <div className={s.folha} style={medidas.folha}>
            {/* Sem o otimizador: o visor de plantas amplia este arquivo, e as cotas precisam dele inteiro. */}
            <img
              ref={imagem}
              src={planta.src}
              width={planta.largura}
              height={planta.altura}
              alt={planta.alt}
              loading="lazy"
              decoding="async"
            />
            {ambientes.map((a, i) => (
              <button
                key={a.nome}
                type="button"
                className={s.ponto}
                data-aberto={i === atual ? '' : undefined}
                style={{ left: `${a.x}%`, top: `${a.y}%` }}
                tabIndex={-1}
                aria-hidden="true"
                onPointerEnter={(evento) => apontar(evento, i)}
                onPointerLeave={() => window.clearTimeout(espera.current)}
                onClick={() => abrir(i)}
              >
                {a.numero}
              </button>
            ))}
          </div>
        </div>
        <div className={s.rodape}>
          <p>{planta.legenda}</p>
          {/* Quem amplia é o visor de plantas do site (LightboxPlantas), que abre com
              o clique na imagem. O botão repete esse clique, também pelo teclado. */}
          <button type="button" onClick={() => imagem.current?.click()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3M11 8v6M8 11h6" />
            </svg>
            Ampliar
          </button>
        </div>
      </div>

      <div ref={lista} className={s.lista} role="group" aria-label={rotuloDaLista}>
        {ambientes.map((a, i) => (
          <button
            key={a.nome}
            type="button"
            aria-pressed={i === atual}
            onPointerEnter={() => pedir(i)}
            onClick={() => abrir(i)}
          >
            {a.numero && <span>{a.numero}</span>}
            {a.nome}
          </button>
        ))}
      </div>

      <div className={s.janela}>
        <div className={s.fotos}>
          {pedidas.map((i) => {
            const a = ambientes[i];
            if (!a.foto) {
              return (
                <div
                  key={a.nome}
                  className={classeDaFoto(i)}
                  style={{
                    background: `#fff url(${planta.src}) ${centralizar(a.x)} ${centralizar(a.y)} / ${ZOOM_DO_DETALHE * 100}% no-repeat`,
                  }}
                />
              );
            }
            return (
              <img
                key={a.nome}
                className={classeDaFoto(i)}
                {...imagemOtimizada(a.foto)}
                sizes="(max-width: 1024px) 92vw, 480px"
                alt={a.alt ?? a.nome}
                aria-hidden={i !== atual}
                loading={i === 0 ? 'lazy' : undefined}
                onLoad={() => setCarregadas((lista) => (lista.includes(i) ? lista : [...lista, i]))}
              />
            );
          })}
        </div>
        <div className={s.texto} aria-live="polite">
          <p key={ambiente.nome}>
            <strong>{ambiente.nome}</strong>
            {ambiente.texto && <span>{ambiente.texto}</span>}
            <small>{ambiente.foto ? 'Perspectiva ilustrativa' : 'Detalhe da planta'}</small>
          </p>
        </div>
      </div>
    </div>
  );
}
