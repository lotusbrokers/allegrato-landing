'use client';

/**
 * As seis casas-referência. Cada casa se mostra em fachada, área da piscina e, em
 * quatro delas, a planta humanizada; a troca de imagem se abre em flor, como a
 * abertura da página. Ao lado, o mapa voa até o lote para o qual a casa foi pensada:
 * o número do lote está no texto do projeto e escrito no desenho.
 */

import { useState } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import s from './GranVilleCasas.module.css';
import GranVilleMapa from './GranVilleMapa';
import { useEntrada } from './useEntrada';

type Vista = 'fachada' | 'piscina' | 'planta';
const VISTAS: Record<Vista, string> = { fachada: 'Fachada', piscina: 'Área da piscina', planta: 'Planta' };

type Casa = {
  nome: string;
  arquiteto: string;
  lote: string;
  /** O lote na implantação, em pixels do desenho, e o centro dele. */
  contorno: string;
  centro: { x: number; y: number };
  fachada: string;
  piscina: string;
  planta?: string;
};

const CASAS: Casa[] = [
  { nome: 'Casa Pôr do Sol', arquiteto: 'Fabiana Pelegrini · Engenharia e Urbanismo', lote: 'Lote 04 · Quadra M', contorno: '836,449 868,481 850,498 823,461', centro: { x: 845, y: 473 }, fachada: 'c980fcdf6805ac98', piscina: '416f2fff3487b992', planta: 'd1957b7c881f78c7' },
  { nome: 'Casa Suspensa', arquiteto: 'GRBX Arquitetos · Gustavo Arbex', lote: 'Lote 03 · Quadra M', contorno: '836,449 848,435 884,461 868,481', centro: { x: 859, y: 457 }, fachada: '45d5a7f1dd9db929', piscina: '818d03269439f563', planta: 'e5e3fd78d7e1e602' },
  { nome: 'Casa Luz', arquiteto: 'Maltarollo Arquitetura · M. Santana e J. Maltarollo', lote: 'Lote 16 · Quadra H', contorno: '672,788 716,775.5 721,793.5 677,806.5', centro: { x: 696, y: 791 }, fachada: 'fabe927e2a5e2109', piscina: '82adadba57765192' },
  { nome: 'Casa Jardim', arquiteto: 'Konstrui Arquitetura · Rafaela Marques', lote: 'Lote 31 · Quadra E', contorno: '715,984 734,983.5 736.5,1029 717.5,1029.5', centro: { x: 726, y: 1006 }, fachada: 'f58901a8e347d477', piscina: '950c5ea5e3b771a0', planta: '407fdb1ac2097f75' },
  { nome: 'Casa Cristal', arquiteto: 'Tania Valeria Arquitetura', lote: 'Lote 26 · Quadra R', contorno: '1086,465 1129,453 1133.5,471 1089.5,483.5', centro: { x: 1110, y: 468 }, fachada: '99720796b0aa41b6', piscina: 'b20cf5ea0d953c57', planta: '2fb2468d8d07f8db' },
  { nome: 'Casa Valentina', arquiteto: 'Mari Arquitetura e Interiores · Maria Luiza', lote: 'Lotes 15 e 16 · Quadra N', contorno: '1064,393.5 1107.5,381 1117.5,416.5 1077,429 1069,412', centro: { x: 1090, y: 405 }, fachada: '5802ecfec4d6b110', piscina: '74e14936d4337adc' },
];

const PERTO_DO_LOTE = 4.8;

const endereco = (arquivo: string) => `/gran-ville-santo-angelo/midia/${arquivo}.webp`;

type Imagem = { casa: Casa; vista: Vista };
/** A cena de chegada: a primeira fachada se abre por cima da planta dela. */
const PRIMEIRA: Imagem = { casa: CASAS[0], vista: 'fachada' };
const PLANTA_DA_PRIMEIRA: Imagem = { casa: CASAS[0], vista: 'planta' };

export default function GranVilleCasas({ aoPedir }: { aoPedir: (oQue: string) => void }) {
  const { ref, esperando } = useEntrada<HTMLDivElement>(0.6);
  const [aberta, setAberta] = useState(PRIMEIRA);
  /** A que fica por baixo enquanto a outra se abre. */
  const [anterior, setAnterior] = useState(PLANTA_DA_PRIMEIRA);
  const [carregada, setCarregada] = useState(true);
  const { casa, vista } = aberta;

  const mostrar = (imagem: Imagem) => {
    if (imagem.casa === casa && imagem.vista === vista) return;
    setAnterior(aberta);
    setAberta(imagem);
    setCarregada(false);
  };

  return (
    <div className={s.casas}>
      <div className={s.palco} ref={ref}>
        <ImagemDaCasa key={`por-baixo-${anterior.casa.nome}-${anterior.vista}`} imagem={anterior} porBaixo />
        <ImagemDaCasa
          key={`${casa.nome}-${vista}`}
          imagem={aberta}
          className={esperando || !carregada ? s.fechada : s.abrindo}
          aoCarregar={() => setCarregada(true)}
        />
        <div className={s.vistas} role="group" aria-label={`Imagens da ${casa.nome}`}>
          {(Object.keys(VISTAS) as Vista[])
            .filter((opcao) => casa[opcao])
            .map((opcao) => (
              <button key={opcao} type="button" aria-pressed={opcao === vista} onClick={() => mostrar({ casa, vista: opcao })}>
                {VISTAS[opcao]}
              </button>
            ))}
        </div>
      </div>

      <div className={s.lateral}>
        <div className={s.mapa} aria-hidden="true">
          <GranVilleMapa
            camera={{ ...casa.centro, zoom: PERTO_DO_LOTE }}
            desenho={CASAS.map(({ nome, contorno }) => (
              <polygon key={nome} className={s.lote} points={contorno} data-aceso={nome === casa.nome} />
            ))}
          />
        </div>
        {/* As seis fichas vão no HTML e ocupam o mesmo lugar: a altura não muda na troca. */}
        <div className={s.fichas}>
          {CASAS.map((outra, i) => (
            <div key={outra.nome} className={s.ficha} data-aberta={outra === casa}>
              <span className={s.numero}>Projeto {String(i + 1).padStart(2, '0')}</span>
              <h3>{outra.nome}</h3>
              <p>{outra.arquiteto}</p>
              <p className={s.endereco}>{outra.lote}</p>
              <button type="button" className="btn" onClick={() => aoPedir(`uma casa como a ${outra.nome}`)}>
                Quero uma casa assim
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className={s.lista} role="group" aria-label="Escolha a casa">
        {CASAS.map((outra) => (
          <button
            key={outra.nome}
            type="button"
            aria-pressed={outra === casa}
            onClick={() => mostrar({ casa: outra, vista: vista === 'planta' && !outra.planta ? 'fachada' : vista })}
          >
            <img {...imagemOtimizada(endereco(outra.fachada), [256, 384, 640])} sizes="(max-width: 760px) 40vw, 180px" alt="" loading="lazy" />
            {outra.nome}
          </button>
        ))}
      </div>
    </div>
  );
}

function ImagemDaCasa({
  imagem,
  porBaixo = false,
  className = '',
  aoCarregar,
}: {
  imagem: Imagem;
  porBaixo?: boolean;
  className?: string;
  aoCarregar?: () => void;
}) {
  const { casa, vista } = imagem;
  const src = endereco(casa[vista] ?? casa.fachada);
  const textos: Record<Vista, string> = {
    fachada: `${casa.nome}, projeto de referência`,
    piscina: `${casa.nome}, área de piscina`,
    planta: `Planta humanizada da ${casa.nome}`,
  };
  // A planta vai no tamanho original: é ela que o visor de plantas do site amplia.
  const arquivo = vista === 'planta' ? { src } : { ...imagemOtimizada(src), sizes: '(max-width: 960px) 100vw, 800px' };
  // Só as da chegada esperam a rolagem. As escolhidas vêm na hora: recortadas a zero,
  // o navegador não as consideraria na tela.
  const daChegada = imagem === PRIMEIRA || imagem === PLANTA_DA_PRIMEIRA;

  return (
    <img
      {...arquivo}
      className={`${s.imagem} ${className}`}
      data-vista={vista}
      alt={porBaixo ? '' : textos[vista]}
      loading={daChegada ? 'lazy' : 'eager'}
      onLoad={aoCarregar}
    />
  );
}
