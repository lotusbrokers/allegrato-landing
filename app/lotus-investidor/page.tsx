import type { Metadata } from 'next';
import Link from 'next/link';
import LotusHeader from '@/components/LotusHeader';
import LotusInvestidorContato from '@/components/LotusInvestidorContato';
import LotusInvestidorEstudos from '@/components/LotusInvestidorEstudos';
import RodapeDoPortal from '@/components/RodapeDoPortal';
import s from '@/components/LotusInvestidor.module.css';
import { buscarIncc, type Incc } from '@/lib/incc';
import {
  cartoesDosEstudos,
  dataCompleta,
  emPercentual,
  linhasDoComparativo,
  linhasDoHistorico,
  mesPorExtenso,
  mesSeguinte,
  resumoDaEdicao,
} from '@/lib/investidor';
import { buscarEstudosDoInvestidor } from '@/lib/investidor-dados';
import { IMAGEM_COMPARTILHAMENTO } from '@/lib/site';

// Página do investidor, pedida pela Lotus em 21/12/2026 (modelo "Página do
// investidor · Lotus", do Claude Design). Os estudos vêm da Dash e o INCC do
// Banco Central (ver lib/investidor.ts e lib/incc.ts). A página é refeita a
// cada hora, e a Dash pode pedir a regeneração na hora em que publica uma
// edição (/api/revalidate).
//
// Antes da primeira edição a página fica no ar com o topo, o INCC, o método e
// o cadastro, mas fora do Google: não há estudo para mostrar ainda.
export const revalidate = 3600;

const URL_DA_PAGINA = 'https://www.lotusbrokers.com.br/lotus-investidor';

export async function generateMetadata(): Promise<Metadata> {
  const { edicao } = await buscarEstudosDoInvestidor();
  return {
    title: 'Rentabilidade dos lançamentos, mês a mês | Lotus Brokers',
    description:
      'Estudos de rentabilidade dos lançamentos parceiros da Lotus: valorização projetada, renda de aluguel e retorno total (TIR) em três cenários, revisados todo mês.',
    alternates: { canonical: URL_DA_PAGINA },
    ...(edicao ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      siteName: 'Lotus Brokers',
      type: 'website',
      url: URL_DA_PAGINA,
      title: 'Quanto rende cada lançamento, mês a mês',
      description: 'Valorização projetada, renda de aluguel e retorno total de cada lançamento parceiro da Lotus, revisados todo mês.',
      images: [IMAGEM_COMPARTILHAMENTO],
    },
    twitter: { card: 'summary_large_image' },
  };
}

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://www.lotusbrokers.com.br/' },
    { '@type': 'ListItem', position: 2, name: 'Lançamentos', item: 'https://www.lotusbrokers.com.br/lotus-lancamentos' },
    { '@type': 'ListItem', position: 3, name: 'Área do investidor', item: URL_DA_PAGINA },
  ],
};

const PASSOS_DO_METODO = [
  {
    titulo: 'Preço de entrada',
    texto: 'Partimos da tabela vigente de cada construtora parceira e do fluxo real de pagamento.',
  },
  {
    titulo: 'Comparáveis do Mapa Lotus',
    texto: 'Cruzamos com o preço de imóveis prontos e vendidos no mesmo bairro e padrão.',
  },
  {
    titulo: 'Renda de aluguel',
    texto: 'Usamos aluguéis praticados na região, com vacância e custos de administração.',
  },
  {
    titulo: 'Três cenários, todo mês',
    texto: 'Conservador, base e otimista, revisados mensalmente com os dados novos do mercado.',
  },
];

/** "INCC-M em 12 meses (até nov/2026)" e o valor. */
function linhaDoIncc(incc: Incc) {
  const mes = mesPorExtenso(incc.mes).slice(0, 3);
  const ano = incc.mes.slice(0, 4);
  return { rotulo: `INCC-M em 12 meses (até ${mes}/${ano})`, valor: emPercentual(incc.acumulado12Meses) };
}

export default async function PaginaDoInvestidor() {
  const [pagina, incc] = await Promise.all([buscarEstudosDoInvestidor(), buscarIncc()]);
  const { edicao } = pagina;
  const cartoes = cartoesDosEstudos(pagina);
  const comparativo = linhasDoComparativo(pagina);
  const historico = linhasDoHistorico(pagina);
  const resumo = resumoDaEdicao(pagina);
  const temEstudos = edicao !== null && cartoes.length > 0;
  const atualizadoEm = edicao?.publicadaEm ? dataCompleta(edicao.publicadaEm) : null;
  const indice = incc ? linhaDoIncc(incc) : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <LotusHeader active="lancamentos" />

      <main className={s.pagina}>
        <section className={`${s.secao} ${s.escura}`}>
          <div className={s.hero}>
            <div className={s.heroTexto}>
              <span className={s.olho}>Para investidores</span>
              <h1 className={s.h1}>
                Quanto rende cada lançamento, <strong>mês a mês.</strong>
              </h1>
              <p className={s.texto}>
                Estudos de rentabilidade dos lançamentos parceiros da Lotus, com valorização projetada, renda de aluguel e
                retorno total. Os números são revisados todo mês com os dados do Mapa Lotus.
              </p>
              <div className={s.botoes}>
                {temEstudos ? (
                  <>
                    <a className={s.cta} href="#lancamentos">
                      Ver os estudos deste mês
                    </a>
                    <a className={s.ctaTexto} href="#comparativo">
                      Comparar lançamentos
                    </a>
                  </>
                ) : (
                  <a className={s.cta} href="#contato">
                    Quero receber a primeira edição
                  </a>
                )}
              </div>
            </div>

            <div className={s.caixa}>
              <span className={s.olho}>{edicao ? `Edição de ${mesPorExtenso(edicao.mes)}` : 'Primeira edição'}</span>
              <span className={s.caixaTitulo}>{temEstudos ? 'O estudo deste mês' : 'Em preparação'}</span>
              {!temEstudos && (
                <p className={s.caixaTexto}>
                  Os estudos de cada lançamento entram aqui assim que a primeira edição for publicada. Cadastre o seu
                  WhatsApp para receber o resumo.
                </p>
              )}
              {resumo.map((item) => (
                <div key={item.rotulo} className={s.linhaDaCaixa}>
                  <span>{item.rotulo}</span>
                  <span>{item.valor}</span>
                </div>
              ))}
              {indice && (
                <>
                  <div className={s.linhaDaCaixa}>
                    <span>{indice.rotulo}</span>
                    <span>{indice.valor}</span>
                  </div>
                  <p className={s.fonte}>
                    INCC-M da FGV, pela série 7456 do Banco Central. É o índice que corrige o saldo durante a obra.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {temEstudos && <LotusInvestidorEstudos cartoes={cartoes} atualizadoEm={atualizadoEm} />}

        {temEstudos && (
          <section id="comparativo" className={`${s.secao} ${s.clara} ${s.ancora}`}>
            <div className={s.conteudo}>
              <div className={s.cabeca}>
                <span className={s.olho}>Comparativo do mês</span>
                <h2 className={s.titulo}>Todos os lançamentos lado a lado</h2>
                <p className={s.texto}>
                  Valores do cenário base. A seta mostra a variação da TIR em relação ao mês anterior.
                </p>
              </div>
              <div className={s.tabelaCaixa} role="region" aria-label="Comparativo dos lançamentos" tabIndex={0}>
                <table className={s.tabela}>
                  <thead>
                    <tr>
                      <th scope="col" className={s.esquerda}>
                        Lançamento
                      </th>
                      <th scope="col" className={s.esquerda}>
                        Perfil
                      </th>
                      <th scope="col">Preço m²</th>
                      <th scope="col">Valorização</th>
                      <th scope="col">Aluguel a.a.</th>
                      <th scope="col">TIR</th>
                      <th scope="col">Vs. mês anterior</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparativo.map((l) => (
                      <tr key={l.nome}>
                        <th scope="row" className={s.esquerda}>
                          {l.href ? (
                            <Link href={l.href} className={s.tabelaNome}>
                              {l.nome}
                            </Link>
                          ) : (
                            <span className={s.tabelaNome}>{l.nome}</span>
                          )}
                          <span className={s.tabelaApoio}>{l.apoio}</span>
                        </th>
                        <td className={s.esquerda}>{l.perfil}</td>
                        <td>{l.precoM2}</td>
                        <td>{l.valorizacao}</td>
                        <td>{l.aluguel}</td>
                        <td className={s.tir}>{l.tir}</td>
                        <td>{l.variacao}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Verde como no modelo; creme antes da primeira edição, para não emendar
            três faixas verdes (topo, método e contato). */}
        <section className={`${s.secao} ${temEstudos ? s.escura : s.clara}`}>
          <div className={s.duasColunas}>
            <div className={s.colunaTexto}>
              <span className={s.olho}>Como fazemos o estudo</span>
              <h2 className={s.titulo}>Número de investidor, não de folheto.</h2>
              <p className={s.texto}>
                Cada estudo cruza a tabela da construtora com dados de mercado. E é refeito todo mês, para você
                acompanhar se a tese continua de pé.
              </p>
            </div>
            <ol className={`${s.colunaLista} ${s.passos}`}>
              {PASSOS_DO_METODO.map((passo, i) => (
                <li key={passo.titulo} className={s.passo}>
                  <span className={s.olho}>
                    Passo {i + 1} de {PASSOS_DO_METODO.length}
                  </span>
                  <h3 className={s.passoTitulo}>{passo.titulo}</h3>
                  <p>{passo.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {historico.length > 1 && (
          <section className={`${s.secao} ${s.clara}`}>
            <div className={s.duasColunas}>
              <div className={s.colunaTexto}>
                <span className={s.olho}>Histórico de atualizações</span>
                <h2 className={s.titulo}>Todo mês, um estudo novo</h2>
                <p className={s.texto}>
                  As edições anteriores ficam guardadas aqui, para você ver como cada lançamento evoluiu desde que
                  entrou na carteira.
                </p>
              </div>
              <ul className={s.colunaLista}>
                {historico.map((h) => (
                  <li key={h.mes} className={s.edicao}>
                    <span className={s.edicaoMes}>{h.mes}</span>
                    <span className={s.edicaoNota}>{h.nota}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section id="contato" className={`${s.secao} ${s.escura} ${s.ancora}`}>
          <div className={s.contato}>
            <div className={s.contatoTexto}>
              <span className={s.olho}>Fale com um especialista</span>
              <h2 className={s.titulo}>Quer montar a sua carteira de lançamentos?</h2>
              <p className={s.texto}>
                Um corretor especialista em investimento analisa o seu objetivo, valorização, renda ou os dois, e indica
                as unidades com o melhor estudo do mês. A Lia manda o resumo no <strong>WhatsApp</strong> sempre que sair
                uma nova edição.
              </p>
            </div>
            <LotusInvestidorContato proximaEdicao={edicao ? mesPorExtenso(mesSeguinte(edicao.mes)) : null} />
          </div>
        </section>

        <section className={`${s.secao} ${s.clara} ${s.aviso}`}>
          <p>
            <strong>Importante:</strong> os estudos são projeções feitas a partir de premissas de mercado e podem mudar a
            cada atualização. Rentabilidade projetada não é garantia de retorno. Valores, prazos e condições dependem da
            tabela vigente de cada construtora. Antes de investir, converse com o seu corretor e, se precisar, com um
            assessor financeiro.
          </p>
        </section>
      </main>

      <RodapeDoPortal />
    </>
  );
}
