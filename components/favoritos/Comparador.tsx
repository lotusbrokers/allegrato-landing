import Link from 'next/link';
import type { ReactNode } from 'react';
import { escreverMedia, mediaDasNotas, resumoDaOpiniao, TOPICOS, type Convidado, type Opinioes } from '@/lib/favoritos/regras';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import type { ImovelBusca } from '@/lib/imoveis';
import s from './lista.module.css';

const MAXIMO = 4;

function Linha({ rotulo, valores, destaques = [] }: { rotulo: string; valores: ReactNode[]; destaques?: boolean[] }) {
  return (
    <tr>
      <th scope="row">{rotulo}</th>
      {valores.map((valor, i) => (
        <td key={i} className={destaques[i] ? s.melhor : undefined}>
          {valor}
        </td>
      ))}
    </tr>
  );
}

/** A maior nota da linha fica em verde, quando há outra para comparar. Sem nota nenhuma, a linha não aparece. */
function LinhaDeNotas({ rotulo, notas, escrever = String }: { rotulo: string; notas: (number | null)[]; escrever?: (nota: number) => string }) {
  const dadas = notas.filter((nota) => nota !== null);
  if (dadas.length === 0) return null;
  const maior = dadas.length > 1 ? Math.max(...dadas) : null;
  return (
    <Linha
      rotulo={rotulo}
      valores={notas.map((nota) => (nota === null ? '–' : escrever(nota)))}
      destaques={notas.map((nota) => nota !== null && nota === maior)}
    />
  );
}

/** Os primeiros imóveis da lista lado a lado: ficha, notas da pessoa e o que os convidados acharam. */
export default function Comparador({
  imoveis,
  minhas,
  convidados = [],
}: {
  imoveis: ImovelBusca[];
  /** Ausente quando a pessoa não tem onde dar notas. */
  minhas?: Opinioes;
  convidados?: Convidado[];
}) {
  const comparados = imoveis.slice(0, MAXIMO);
  const medias = comparados.map((im) => mediaDasNotas(minhas?.[im.codigo]));
  const explicacao = [
    imoveis.length > MAXIMO && `Aqui entram os ${MAXIMO} primeiros da lista.`,
    minhas && 'As notas que você der nos imóveis aparecem aqui, com a maior de cada linha em verde.',
  ].filter(Boolean);
  const queResponderam = convidados.filter(({ opinioes }) => comparados.some((im) => resumoDaOpiniao(opinioes[im.codigo])));

  return (
    <div className={s.comparador}>
      <h2 id="comparar">Comparar lado a lado</h2>
      {explicacao.length > 0 && <p>{explicacao.join(' ')}</p>}
      <div className={s.rolagem} role="region" aria-labelledby="comparar" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <td />
              {comparados.map((im) => (
                <th key={im.id} scope="col">
                  {im.img && <img {...imagemOtimizada(im.img, [256, 384])} sizes="180px" alt="" loading="lazy" />}
                  <Link href={'/lotus-imovel/' + im.codigo}>{im.codigo}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Linha rotulo="Preço" valores={comparados.map((im) => im.price)} />
            <Linha rotulo="Área" valores={comparados.map((im) => (im.area ? `${im.area} m²` : '–'))} />
            <Linha rotulo="Quartos" valores={comparados.map((im) => im.beds || '–')} />
            <Linha rotulo="Vagas" valores={comparados.map((im) => im.vagas || '–')} />
            <Linha
              rotulo="Bairro"
              valores={comparados.map((im) => (
                <Link key={im.id} href={`/lotus-imovel/${im.codigo}#mapa`}>
                  {im.neighborhood}
                </Link>
              ))}
            />
          </tbody>
          {medias.some((media) => media !== null) && (
            <tbody>
              <tr className={s.grupo}>
                <th scope="rowgroup" colSpan={comparados.length + 1}>
                  Suas notas
                </th>
              </tr>
              {TOPICOS.map(([topico, rotulo]) => (
                <LinhaDeNotas key={topico} rotulo={rotulo} notas={comparados.map((im) => minhas?.[im.codigo]?.notas?.[topico] ?? null)} />
              ))}
              <LinhaDeNotas rotulo="Média" notas={medias} escrever={escreverMedia} />
            </tbody>
          )}
          {queResponderam.length > 0 && (
            <tbody>
              <tr className={s.grupo}>
                <th scope="rowgroup" colSpan={comparados.length + 1}>
                  Quem decide com você
                </th>
              </tr>
              {queResponderam.map(({ id, nome, opinioes }) => (
                <Linha key={id} rotulo={nome} valores={comparados.map((im) => resumoDaOpiniao(opinioes[im.codigo]) || '–')} />
              ))}
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}
