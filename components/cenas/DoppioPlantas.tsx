'use client';

/**
 * As plantas do Doppio: escolher a metragem troca o desenho e a ficha na hora.
 * As unidades de 156 e 191 m² têm duas opções, que se encaixam uma sobre a
 * outra: o divisor mostra o que sai do lugar para a sala crescer.
 *
 * Todas as plantas vão no HTML, mesmo as que não estão abertas, para o Google ler.
 */

import { useRef, useState } from 'react';
import { fotoDaLanding } from '@/lib/imagem-otimizada';
import ComparaPlantas from './ComparaPlantas';
import Pedido, { type Empreendimento } from './Pedido';
import s from './DoppioPlantas.module.css';
import { useEntrada } from './useEntrada';

type Aba = 'tipo' | 'garden' | 'plana' | 'duplex';

/** `corte` só existe enquanto o divisor não está encostado numa das opções. */
type EscolhaDePlanta = { aba: Aba; planta: number; corte?: number };

type Desenho = { arquivo: string; titulo: string };
type Planta = {
  area: string;
  nome: string;
  finais?: string;
  suites: string;
  vagas: string;
  texto: string;
  desenhos: Desenho[];
};
/** Uma ou duas opções de planta para a mesma unidade. */
type Unidade = Planta[];

/*
 * Partiu do `tipologies` do fonte. Em 19/11/2026 foi conferido com o tour
 * oficial (doppio.zamitt.com/plantas) e com as plantas do material ZT085:
 *  - entrou a Planta Tipo de 191 m² dos finais 2 e 5, com 4 suítes, que o
 *    fonte não tinha (só trazia a opção de living ampliado);
 *  - Garden I e II estavam trocados: no material, o Garden I é o de 212 m²
 *    (finais 2 e 5) e o II, o de 186 m² (finais 3 e 4);
 *  - a 442 m² é a "Cobertura Plana Ampliada" do material (Unidade 201 no tour)
 *    e a 434 m², a "Cobertura Plana" (Unidade 211);
 *  - a aba Apartamentos Tipo vai da menor à maior metragem, como o título da
 *    seção ("De 156 m² ao topo"). No fonte, ela abria na de 210 m², a única do
 *    tipo sem imagem no material.
 *
 * As imagens da 210 m² e das três duplex não estão no material: ver FolhaDaPlanta.
 */
const TIPOLOGIAS: { aba: Aba; nome: string; unidades: Unidade[] }[] = [
  {
    aba: 'tipo',
    nome: 'Apartamentos Tipo',
    unidades: [
      [
        { area: '156 m²', nome: 'Planta Tipo', finais: 'Finais 3 e 4', suites: '3 suítes', vagas: '3 vagas', texto: 'Três suítes e living de pé-direito duplo de 5,60 m, com hall social privativo.', desenhos: [{ arquivo: 'tipo156a', titulo: 'Planta Tipo · Finais 3 e 4' }] },
        { area: '156 m²', nome: 'Opção II · Living Ampliado', finais: 'Finais 3 e 4', suites: '2 suítes', vagas: '3 vagas', texto: 'Segunda opção dos finais 3 e 4, com living ampliado, duas suítes e pé-direito duplo de 5,60 m.', desenhos: [{ arquivo: 'tipo156b', titulo: 'Opção II Living Ampliado · Finais 3 e 4' }] },
      ],
      [
        { area: '191 m²', nome: 'Planta Tipo', finais: 'Finais 2 e 5', suites: '4 suítes', vagas: '3 vagas', texto: 'Quatro suítes e living de pé-direito duplo de 5,60 m, com hall social privativo.', desenhos: [{ arquivo: 'tipo191a', titulo: 'Planta Tipo · Finais 2 e 5' }] },
        { area: '191 m²', nome: 'Opção Living Ampliado', finais: 'Finais 2 e 5', suites: '3 suítes', vagas: '3 vagas', texto: 'Opção com living ampliado e pé-direito duplo de 5,60 m, com três suítes e hall social privativo.', desenhos: [{ arquivo: 'tipo191b', titulo: 'Opção Living Ampliado · Finais 2 e 5' }] },
      ],
      [
        { area: '210 m²', nome: 'Planta Tipo', finais: 'Finais 1 e 6', suites: '3 suítes', vagas: '3 vagas', texto: 'A maior metragem entre os apartamentos tipo, com living de pé-direito duplo de 5,60 m e hall social privativo.', desenhos: [{ arquivo: 'tipo210', titulo: 'Planta Tipo · Finais 1 e 6' }] },
      ],
    ],
  },
  {
    aba: 'garden',
    nome: 'Gardens',
    unidades: [
      [{ area: '212 m²', nome: 'Garden I', finais: 'Finais 2 e 5', suites: '4 suítes', vagas: '3 vagas', texto: 'Quatro suítes e amplo jardim privativo, com living de pé-direito duplo de 5,60 m.', desenhos: [{ arquivo: 'gar212', titulo: 'Garden I · Finais 2 e 5' }] }],
      [{ area: '186 m²', nome: 'Garden II', finais: 'Finais 3 e 4', suites: '3 suítes', vagas: '3 vagas', texto: 'Garden com área externa privativa e living de pé-direito duplo de 5,60 m.', desenhos: [{ arquivo: 'gar186', titulo: 'Garden II · Finais 3 e 4' }] }],
      [{ area: '244 m²', nome: 'Garden III', finais: 'Finais 1 e 6', suites: '3 suítes', vagas: '3 vagas', texto: 'O maior garden, com generosa área externa privativa e living de pé-direito duplo.', desenhos: [{ arquivo: 'gar244', titulo: 'Garden III · Finais 1 e 6' }] }],
    ],
  },
  {
    aba: 'plana',
    nome: 'Coberturas Planas',
    unidades: [
      [{ area: '442 m²', nome: 'Cobertura Plana', suites: '4 suítes', vagas: '5 vagas', texto: 'Cobertura em um único pavimento, com quatro suítes e cinco vagas demarcadas.', desenhos: [{ arquivo: 'plana442', titulo: 'Cobertura Plana' }] }],
      [{ area: '434 m²', nome: 'Cobertura Plana II', suites: '4 suítes', vagas: '5 vagas', texto: 'Segunda opção de cobertura plana, com quatro suítes e cinco vagas demarcadas.', desenhos: [{ arquivo: 'plana434', titulo: 'Cobertura Plana II' }] }],
    ],
  },
  {
    aba: 'duplex',
    nome: 'Coberturas Duplex',
    unidades: [
      [{ area: '375 m²', nome: 'Cobertura Duplex I', finais: 'Finais 2 e 5', suites: '4 suítes', vagas: '4 vagas', texto: 'Dois pavimentos integrados, com quatro suítes e living de pé-direito duplo de 5,60 m.', desenhos: [{ arquivo: 'dpx375i', titulo: 'Pavimento Inferior' }, { arquivo: 'dpx375s', titulo: 'Pavimento Superior' }] }],
      [{ area: '307 m²', nome: 'Cobertura Duplex II', finais: 'Finais 3 e 4', suites: '4 suítes', vagas: '4 vagas', texto: 'Dois pavimentos integrados, com quatro suítes distribuídas entre os níveis.', desenhos: [{ arquivo: 'dpx307i', titulo: 'Pavimento Inferior' }, { arquivo: 'dpx307s', titulo: 'Pavimento Superior' }] }],
      [{ area: '374 m²', nome: 'Cobertura Duplex III', finais: 'Finais 1 e 6', suites: '4 suítes', vagas: '4 vagas', texto: 'Dois pavimentos integrados dos finais 1 e 6, com quatro suítes e living de pé-direito duplo.', desenhos: [{ arquivo: 'dpx374i', titulo: 'Pavimento Inferior' }, { arquivo: 'dpx374s', titulo: 'Pavimento Superior' }] }],
    ],
  },
];

const SO_A_PRIMEIRA = 100;
const SO_A_SEGUNDA = 0;
/** Os quartos da Planta Tipo de um lado, a sala do Living Ampliado do outro. */
export const PRIMEIRA_ESCOLHA: EscolhaDePlanta = { aba: 'tipo', planta: 0, corte: 58 };

const endereco = (desenho: Desenho) => `/doppio-jundiai/plantas/${desenho.arquivo}.webp`;
const descricao = (planta: Planta, desenho: Desenho) => `Planta de ${planta.area}, ${desenho.titulo}`;

export default function DoppioPlantas({
  escolha,
  aoEscolher,
  empreendimento,
}: {
  escolha: EscolhaDePlanta;
  aoEscolher: (escolha: EscolhaDePlanta) => void;
  empreendimento: Empreendimento;
}) {
  const aberta = TIPOLOGIAS.find((t) => t.aba === escolha.aba) ?? TIPOLOGIAS[0];

  return (
    <>
      <div className="tabs" role="group" aria-label="Tipo de unidade" data-surge="">
        {TIPOLOGIAS.map((t) => (
          <button
            key={t.aba}
            type="button"
            className="tipo-tab"
            aria-pressed={t === aberta}
            onClick={() => aoEscolher({ aba: t.aba, planta: 0 })}
          >
            {t.nome}
          </button>
        ))}
      </div>
      <p className={s.rotulo}>Escolha a metragem</p>
      <div className={s.metragens} role="group" aria-label="Metragem">
        {aberta.unidades.flat().map((planta, i) => (
          <button
            key={planta.desenhos[0].arquivo}
            type="button"
            className="medida-chip"
            aria-pressed={i === escolha.planta}
            onClick={() => aoEscolher({ aba: aberta.aba, planta: i })}
          >
            <span className="m-area">{planta.area}</span>
            <span className="m-sub">{planta.nome}</span>
          </button>
        ))}
      </div>

      {TIPOLOGIAS.map((t) =>
        t.unidades.map((unidade, u) => {
          const primeira = t.unidades.slice(0, u).flat().length;
          return (
            <FichaDaUnidade
              key={unidade[0].desenhos[0].arquivo}
              unidade={unidade}
              opcao={t === aberta ? escolha.planta - primeira : -1}
              corte={escolha.corte}
              aoEscolher={(opcao, corte) => aoEscolher({ aba: t.aba, planta: primeira + opcao, corte })}
              empreendimento={empreendimento}
            />
          );
        }),
      )}
    </>
  );
}

function FichaDaUnidade({
  unidade,
  opcao,
  corte,
  aoEscolher,
  empreendimento,
}: {
  unidade: Unidade;
  /** Opção escolhida; fora da lista, a ficha está fechada. */
  opcao: number;
  corte?: number;
  aoEscolher: (opcao: number, corte?: number) => void;
  empreendimento: Empreendimento;
}) {
  const { ref: comparacao, esperando } = useEntrada<HTMLDivElement>();
  const [pedindo, setPedindo] = useState(false);
  const planta = unidade[opcao];
  const [a, b] = unidade;
  const id = `planta-${a.desenhos[0].arquivo}`;
  // Escolher outra metragem fecha o pedido desta: na volta, ele não reabre sozinho.
  if (pedindo && !planta) setPedindo(false);

  return (
    <div className={s.ficha} hidden={!planta}>
      <div>
        {unidade.map((p, i) => (
          <div key={p.nome} hidden={i !== Math.max(0, opcao)}>
            <p className={s.nome}>
              {p.nome}
              {p.finais && <span> · {p.finais}</span>}
            </p>
            <p className={s.area}>{p.area}</p>
            <ul className={s.resumo}>
              <li className="pill">{p.suites}</li>
              <li className="pill">{p.vagas}</li>
              <li className="pill">Pé-direito duplo 5,60 m</li>
            </ul>
            <p className={s.texto}>{p.texto}</p>
          </div>
        ))}
        <button type="button" className={`btn-gold ${s.pedir}`} aria-expanded={pedindo} onClick={() => setPedindo(true)}>
          Quero a planta de {a.area}
        </button>
      </div>

      <div className={s.desenhos}>
        {b ? (
          <>
            <ComparaPlantas
              ref={comparacao}
              a={{ src: endereco(a.desenhos[0]), largura: 2000, altura: 1250, alt: descricao(a, a.desenhos[0]) }}
              b={{ src: endereco(b.desenhos[0]), largura: 2000, altura: 1250, alt: descricao(b, b.desenhos[0]) }}
              // Na chegada, o divisor sai da Planta Tipo e mostra a sala crescendo.
              corte={esperando ? SO_A_PRIMEIRA : (corte ?? (opcao === 1 ? SO_A_SEGUNDA : SO_A_PRIMEIRA))}
              rotulo={`Comparar as duas opções da planta de ${a.area}`}
              etiquetas={['Tipo', 'Living ampliado']}
              aoArrastar={(novo) => aoEscolher(novo >= 50 ? 0 : 1, novo)}
            />
            <p className={s.dica}>Arraste o divisor para comparar. Toque na planta para ampliar.</p>
          </>
        ) : (
          a.desenhos.map((d) => <FolhaDaPlanta key={d.arquivo} src={endereco(d)} alt={descricao(a, d)} titulo={d.titulo} />)
        )}
      </div>

      {pedindo && planta && (
        <div className={s.pedido}>
          <div>
            <h3>
              {planta.area}, {planta.nome}
            </h3>
            <p>Deixe seu contato e receba esta planta, os valores e as condições no WhatsApp.</p>
          </div>
          <Pedido
            id={id}
            empreendimento={empreendimento}
            botao="Receber esta planta"
            pedido={`a planta de ${planta.area}, ${planta.nome}, ${planta.suites}`}
            focarNoNome
          />
        </div>
      )}
    </div>
  );
}

/**
 * Uma planta sozinha no quadro. Nem todas vieram no material: assim que o
 * arquivo entrar em public/doppio-jundiai/plantas/ a imagem aparece sozinha, e
 * até lá fica um aviso legível no lugar do ícone de imagem quebrada.
 */
function FolhaDaPlanta({ src, alt, titulo }: { src: string; alt: string; titulo: string }) {
  const imagem = useRef<HTMLImageElement>(null);
  const [faltou, setFaltou] = useState(false);

  return (
    <figure className={s.folha}>
      {faltou ? (
        <p>{titulo}: planta disponível sob consulta.</p>
      ) : (
        <>
          <img ref={imagem} {...fotoDaLanding(src)} alt={alt} loading="lazy" width={2000} height={1250} onError={() => setFaltou(true)} />
          <figcaption>{titulo}</figcaption>
          <button type="button" onClick={() => imagem.current?.click()}>
            Ampliar
          </button>
        </>
      )}
    </figure>
  );
}
