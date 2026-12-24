'use client';

/**
 * As plantas do Terrace: escolher a torre muda a metragem, as unidades e o
 * desenho; arrastar mostra a diferença entre as opções A e B; e o pedido abre ali
 * mesmo, com a torre e a opção preenchidas.
 *
 * As três torres vão no HTML, mesmo as que não estão abertas, para o Google ler.
 */

import { useState } from 'react';
import ComparaPlantas, { type DesenhoDaPlanta, type Encaixe } from './ComparaPlantas';
import Pedido, { type Empreendimento } from './Pedido';
import s from './TerracePlantas.module.css';
import { useEntrada } from './useEntrada';

type Opcao = { desenho: DesenhoDaPlanta; texto: string };
type Torre = {
  nome: string;
  area: string;
  unidades: string;
  a: Opcao;
  b: Opcao;
  encaixe?: Encaixe;
};

const planta = (arquivo: string, largura: number, altura: number, alt: string): DesenhoDaPlanta => ({
  src: `/terrace-serra-do-japi/${arquivo}`,
  largura,
  altura,
  alt,
});

const TORRES: Torre[] = [
  {
    nome: 'Torre 1',
    area: '157 m²',
    unidades: '36 unidades · 2 gardens',
    a: {
      desenho: planta('a014.jpg', 930, 831, 'Planta da Torre 1, 157 m², opção A'),
      texto: '157 m² privativos · 2 suítes e 2 dormitórios (1 home office)',
    },
    b: {
      desenho: planta('a008.jpg', 929, 831, 'Planta da Torre 1, 157 m², opção B'),
      texto: '157 m² privativos · 3 suítes e living ampliado',
    },
  },
  {
    nome: 'Torre 2',
    area: '203 m²',
    unidades: '34 unidades',
    a: {
      desenho: planta('a015.jpg', 936, 815, 'Planta da Torre 2, 203 m², opção A'),
      texto: '203 m² privativos · 4 suítes, com varanda na suíte master',
    },
    b: {
      desenho: planta('a013.jpg', 1017, 815, 'Planta da Torre 2, 203 m², opção B'),
      texto:
        '203 m² privativos · 3 suítes com closet, living e banho ampliados e varanda privativa na suíte master',
    },
    encaixe: { largura: 107.84, esquerda: -2.46, topo: -4.66 },
  },
  {
    nome: 'Torre 3',
    area: '173 m²',
    unidades: '34 unidades',
    a: {
      desenho: planta('a009.jpg', 919, 791, 'Planta da Torre 3, 173 m², opção A'),
      texto: '173 m² privativos · 4 dormitórios, 2 suítes e 2 dormitórios (1 home office)',
    },
    b: {
      desenho: planta('a003.jpg', 919, 791, 'Planta da Torre 3, 173 m², opção B'),
      texto: '173 m² privativos · 3 suítes e living ampliado',
    },
    encaixe: { largura: 97, esquerda: -1.63, topo: 2.91 },
  },
];

const SO_A = 100;
const SO_B = 0;
/** Quartos da opção A de um lado, sala da opção B do outro. */
const COMPARANDO = 38;

export default function TerracePlantas({ empreendimento }: { empreendimento: Empreendimento }) {
  const [aberta, setAberta] = useState(0);

  return (
    <>
      <div className="plan-tabs" role="group" aria-label="Escolha a torre" data-surge="">
        {TORRES.map((torre, i) => (
          <button
            key={torre.nome}
            type="button"
            className={i === aberta ? 'plan-tab active' : 'plan-tab'}
            aria-pressed={i === aberta}
            onClick={() => setAberta(i)}
          >
            <span>{torre.nome}</span>
            <i>·</i>
            <span>{torre.area}</span>
          </button>
        ))}
      </div>
      {TORRES.map((torre, i) => (
        <PlantasDaTorre key={torre.nome} torre={torre} aberta={i === aberta} empreendimento={empreendimento} />
      ))}
    </>
  );
}

function PlantasDaTorre({
  torre,
  aberta,
  empreendimento,
}: {
  torre: Torre;
  aberta: boolean;
  empreendimento: Empreendimento;
}) {
  const { ref: palco, esperando } = useEntrada<HTMLDivElement>();
  const [corte, setCorte] = useState(COMPARANDO);
  const [pedindo, setPedindo] = useState(false);

  const letra = corte >= 50 ? 'A' : 'B';
  const id = torre.nome.toLowerCase().replace(' ', '-');

  const ampliar = () => palco.current?.querySelectorAll('img')[letra === 'A' ? 0 : 1].click();

  return (
    <div className={s.painel} hidden={!aberta}>
      <div>
        <ComparaPlantas
          ref={palco}
          a={torre.a.desenho}
          b={torre.b.desenho}
          encaixe={torre.encaixe}
          // Enquanto a pessoa não chega, a opção A aparece inteira; na chegada o
          // divisor corre até o meio e a sala cresce na frente dela.
          corte={esperando ? SO_A : corte}
          rotulo={`Comparar as opções A e B da ${torre.nome}`}
          aoArrastar={setCorte}
        />
        <p className={s.dica}>Arraste o divisor para comparar. Toque na planta para ampliar.</p>
      </div>

      <div className={s.ficha}>
        <h3>
          {torre.nome}
          <strong>{torre.area}</strong>
        </h3>
        <p className={s.unidades}>{torre.unidades}</p>

        <div className={s.opcoes} role="group" aria-label={`Opções de planta da ${torre.nome}`}>
          <button type="button" aria-pressed={letra === 'A'} onClick={() => setCorte(SO_A)}>
            <b>Opção A</b>
            {torre.a.texto}
          </button>
          <button type="button" aria-pressed={letra === 'B'} onClick={() => setCorte(SO_B)}>
            <b>Opção B</b>
            {torre.b.texto}
          </button>
        </div>

        <div className={s.acoes}>
          <button type="button" className="btn" aria-expanded={pedindo} onClick={() => setPedindo(true)}>
            Quero a {torre.nome}, opção {letra}
          </button>
          <button type="button" className={s.ampliar} onClick={ampliar}>
            Ampliar a opção {letra}
          </button>
        </div>
      </div>

      {pedindo && (
        <div className={s.pedido}>
          <div>
            <h4>
              {torre.nome}, {torre.area}, opção {letra}
            </h4>
            <p>Deixe seu contato e receba esta planta, os valores e as condições no WhatsApp.</p>
          </div>
          <Pedido
            id={id}
            empreendimento={empreendimento}
            botao="Receber esta planta"
            pedido={`a ${torre.nome} (${torre.area}), opção ${letra}`}
            focarNoNome
          />
        </div>
      )}
    </div>
  );
}
