import type { Metadata } from 'next';
import Link from 'next/link';
import LotusHeader from '@/components/LotusHeader';
import LotusSimuladorFinanciamento from '@/components/LotusSimuladorFinanciamento';
import RodapeDoPortal from '@/components/RodapeDoPortal';
import { BAIRROS } from '@/lib/bairros';
import { CIDADES_ATENDIDAS, IMAGEM_COMPARTILHAMENTO, SITE } from '@/lib/site';
import {
  LINHAS_MCMV,
  LINHA_DE_MERCADO,
  PARAMETROS_CONFERIDOS_EM,
  TAXA_DE_MERCADO_DA_CAIXA,
  TETO_DO_FGTS,
  emMilhares,
  emPercentual,
  emReais,
} from '@/lib/simulador-financiamento';
import css from './pagina.module.css';

const URL_DA_PAGINA = 'https://www.lotusbrokers.com.br/lotus-simuladores/simulador-de-financiamento';

// Simulador próprio em 3 passos, pedido da Lotus em 09/12/2026, no molde dos
// simuladores de construtora (renda e FGTS → onde morar → contato →
// resultado). A conta e as fontes estão em lib/simulador-financiamento.ts; os
// números desta página saem de lá, para a tabela e o FAQ não desencontrarem
// da conta.
export const metadata: Metadata = {
  title: 'Simulador de financiamento imobiliário | Lotus Brokers',
  description:
    'Simule em 3 passos o valor do imóvel que cabe na sua renda, com FGTS, Minha Casa, Minha Vida e as taxas da Caixa. Estimativa gratuita e sem compromisso.',
  alternates: { canonical: URL_DA_PAGINA },
  openGraph: {
    siteName: 'Lotus Brokers',
    type: 'website',
    url: URL_DA_PAGINA,
    title: 'Simulador de financiamento imobiliário',
    description: 'Em 3 passos, o valor do imóvel que cabe na sua renda, a entrada com FGTS e a primeira parcela.',
    images: [IMAGEM_COMPARTILHAMENTO],
  },
  twitter: { card: 'summary_large_image' },
};

const conferidoEm = PARAMETROS_CONFERIDOS_EM.split('-').reverse().join('/');
const FAIXA_4 = LINHAS_MCMV[LINHAS_MCMV.length - 1];
const FAIXA_1 = LINHAS_MCMV[0];
/** A última linha com desconto do governo: o topo da Faixa 2. */
const TOPO_DA_FAIXA_2 = LINHAS_MCMV.filter((l) => l.subsidioAte).at(-1) ?? FAIXA_1;
const TAXA_DE_MERCADO = emPercentual(LINHA_DE_MERCADO.taxaCotista);

/** "Faixa 4 (Classe Média)" a partir de "Minha Casa, Minha Vida, Faixa 4 (Classe Média)". */
const nomeDaFaixa = (nome: string) => nome.replace(/^Minha Casa, Minha Vida, /, '');

const COMO_A_CONTA_E_FEITA = [
  {
    titulo: 'Parcela de até 30% da renda',
    texto: 'É o limite que os bancos usam para a primeira parcela. A renda pode somar a de quem compra junto.',
  },
  {
    titulo: 'Entrada a partir de 20%',
    texto: 'É a entrada do financiamento comum. No Minha Casa, Minha Vida ela pode ser menor, com o desconto do programa.',
  },
  {
    titulo: 'Prazo de até 35 anos',
    texto: 'Menor quando a idade de quem é mais velho na compra, somada ao prazo, passa de 80 anos e 6 meses.',
  },
  {
    titulo: 'Juros da sua faixa, mais a TR',
    texto: `Os do Minha Casa, Minha Vida até ${emReais(FAIXA_4.rendaAte)} de renda. Acima disso, ${TAXA_DE_MERCADO} ao ano, a taxa média da Caixa em ${TAXA_DE_MERCADO_DA_CAIXA.mes}.`,
  },
];

const PODER_DE_COMPRA = [
  {
    titulo: 'Some a renda com quem compra junto',
    texto: 'Cônjuge, familiar ou outra pessoa na compra: a renda somada aumenta a parcela possível. O prazo segue a idade de quem é mais velho.',
  },
  {
    titulo: 'Use o FGTS',
    texto: 'Com 3 anos de carteira assinada, o saldo entra na compra e diminui o que sai do seu bolso ou o valor financiado.',
  },
  {
    titulo: 'Dê uma entrada maior',
    texto: 'Cada real a mais na entrada é um real a menos financiado, com parcela e juros menores.',
  },
  {
    titulo: 'Organize as contas antes',
    texto: 'O banco olha o cadastro e as outras dívidas. Nome limpo e menos parcelas em aberto ajudam na análise.',
  },
];

const PERGUNTAS = [
  {
    q: 'O resultado do simulador é a aprovação do financiamento?',
    a: 'Não. É uma estimativa com as regras gerais do crédito imobiliário. A aprovação depende da análise do banco: renda comprovada, cadastro, outras dívidas e a avaliação do imóvel. Um especialista da Lotus acompanha esse caminho com você, junto dos correspondentes bancários parceiros.',
  },
  {
    q: 'Como o simulador chega ao valor do imóvel?',
    a: 'Parte da renda bruta: a primeira parcela pode usar até 30% dela. Com a taxa da sua faixa e o prazo que a idade permite, a conta chega ao valor que o banco financia e soma a entrada de 20%. Se o saldo do FGTS passar da entrada, ele todo entra na compra e o imóvel pode ser maior.',
  },
  {
    q: 'Por que a parcela diminui com o tempo?',
    a: 'A conta usa a tabela SAC, a mais usada no crédito imobiliário: a amortização é igual todo mês e os juros incidem sobre um saldo cada vez menor. Por isso a primeira parcela é a maior. Na tabela Price, as parcelas começam menores e ficam parecidas até o fim, mas o total de juros pago é maior.',
  },
  {
    q: 'Quem pode usar o FGTS na compra do imóvel?',
    a: `Quem tem pelo menos 3 anos de trabalho com carteira assinada, somando todos os empregos. O imóvel precisa ser urbano, residencial e para morar, de até ${emMilhares(TETO_DO_FGTS)}. E quem compra não pode ter financiamento ativo no Sistema Financeiro da Habitação nem imóvel residencial na cidade onde mora, onde trabalha ou onde quer comprar.`,
  },
  {
    q: 'Quais taxas de juros o simulador usa?',
    a: `As da Caixa. Até ${emReais(FAIXA_4.rendaAte)} de renda, as do Minha Casa, Minha Vida para o Sudeste, que o Ministério das Cidades publica e a Caixa aplica: de ${emPercentual(FAIXA_1.taxaCotista)} a ${emPercentual(FAIXA_4.taxaCotista)} ao ano, conforme a faixa, e menores para quem tem 3 anos de FGTS. Acima disso, ${TAXA_DE_MERCADO} ao ano, a taxa média da Caixa em ${TAXA_DE_MERCADO_DA_CAIXA.mes}, segundo o Banco Central. Nas duas, soma-se a TR. As taxas foram conferidas em ${conferidoEm} e podem mudar.`,
  },
  {
    q: 'Qual é a renda máxima do Minha Casa, Minha Vida?',
    a: `${emReais(FAIXA_4.rendaAte)} por mês, na ${nomeDaFaixa(FAIXA_4.nome)}, para imóvel de até ${emMilhares(FAIXA_4.tetoDoImovel ?? 0)}. Nas Faixas 1 e 2, com renda de até ${emReais(TOPO_DA_FAIXA_2.rendaAte)}, o programa pode dar desconto de até ${emMilhares(FAIXA_1.subsidioAte ?? 0)}, e o imóvel vai de ${emMilhares(FAIXA_1.tetoMinimo ?? 0)} a ${emMilhares(FAIXA_1.tetoDoImovel ?? 0)}, conforme a cidade.`,
  },
  {
    q: 'O que fica fora da conta?',
    a: 'Os seguros obrigatórios do financiamento (morte e invalidez, e danos ao imóvel), a tarifa de administração do banco, a correção do saldo pela TR e os custos da compra, como ITBI e registro em cartório. Vale somar esses valores antes de fechar o orçamento.',
  },
];

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: PERGUNTAS.map((p) => ({
    '@type': 'Question',
    name: p.q,
    acceptedAnswer: { '@type': 'Answer', text: p.a },
  })),
};

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://www.lotusbrokers.com.br/' },
    { '@type': 'ListItem', position: 2, name: 'Financiamento e bancos', item: 'https://www.lotusbrokers.com.br/lotus-simuladores' },
    { '@type': 'ListItem', position: 3, name: 'Simulador de financiamento', item: URL_DA_PAGINA },
  ],
};

const WHATSAPP = `https://wa.me/${SITE.telefone.replace(/\D/g, '')}?text=${encodeURIComponent('Olá! Quero simular o financiamento do meu imóvel com um especialista.')}`;

// Só os bairros com guia publicado: são os que o site conhece por nome.
const BAIRROS_SUGERIDOS = BAIRROS.filter((b) => b.publicado).map((b) => ({ nome: b.nome, cidade: b.cidade }));

const S = {
  eyebrow: { fontSize: 13, fontWeight: 600, letterSpacing: '.18em', textTransform: 'uppercase', color: '#b18a4a', margin: '0 0 16px' },
  h2: { fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(24px,3vw,36px)', color: '#15241c', lineHeight: 1.1, margin: '0 0 22px' },
  texto: { fontSize: 16, color: '#3f6249', fontWeight: 300, lineHeight: 1.65, margin: 0 },
  celula: { padding: '12px 14px', borderBottom: '1px solid rgba(21,36,28,.1)', textAlign: 'left', whiteSpace: 'nowrap' },
} as const;

export default function SimuladorDeFinanciamentoPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <LotusHeader active="comprar" />

      <main style={{ background: '#f7f2e8' }}>
        <section className={css.topo}>
          <div className={css.hero}>
            <div className={css.intro}>
              <p style={S.eyebrow}>
                <Link href="/lotus-simuladores" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Financiamento e bancos
                </Link>
              </p>
              <h1 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(32px,4.4vw,52px)', color: '#15241c', lineHeight: 1.05, letterSpacing: '-.02em', margin: '0 0 18px' }}>
                Simulador de financiamento imobiliário
              </h1>
              <p style={{ ...S.texto, fontSize: 17.5, maxWidth: 520 }}>
                Em 3 passos, veja o valor do imóvel que cabe na sua renda, quanto o FGTS ajuda na entrada e a primeira
                parcela, com as regras do Minha Casa, Minha Vida e as taxas da Caixa.
              </p>
            </div>
            <div className={css.cartao}>
              <LotusSimuladorFinanciamento cidades={CIDADES_ATENDIDAS} bairros={BAIRROS_SUGERIDOS} />
            </div>
            <div className={css.lista}>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
                {[
                  'O valor do imóvel que cabe na sua renda',
                  'A entrada e quanto dela o FGTS cobre',
                  'A primeira parcela, o prazo e a taxa',
                  'A linha de crédito da sua faixa de renda',
                ].map((item) => (
                  <li key={item} style={{ display: 'flex', gap: 12, alignItems: 'baseline', fontSize: 15.5, color: '#15241c' }}>
                    <span aria-hidden="true" style={{ color: '#b18a4a', fontWeight: 700 }}>
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <p style={{ ...S.texto, fontSize: 13.5, marginTop: 26 }}>Gratuito e sem compromisso.</p>
              {/* Texto do aviso escrito pela Lotus. A data vem de PARAMETROS_CONFERIDOS_EM, para mudar junto
                  quando as taxas forem conferidas de novo. */}
              <aside className={css.aviso} aria-labelledby="aviso-sobre-a-simulacao">
                <p id="aviso-sobre-a-simulacao" className={css.avisoTitulo}>
                  Importante – sobre a simulação
                </p>
                <p>
                  As taxas utilizadas nesta simulação são calculadas com base nas condições de financiamento
                  disponibilizadas pela <strong>Caixa Econômica Federal</strong>, com valores atualizados em{' '}
                  <strong>{conferidoEm}</strong>.
                </p>
                <p>
                  Esta simulação é apenas uma prévia, com caráter informativo e sem validade como proposta ou aprovação
                  de crédito. As taxas, condições e valores apresentados poderão sofrer alterações conforme as
                  atualizações da instituição financeira e a análise de crédito.
                </p>
                <p>
                  Para obter informações precisas, confirmar as condições vigentes e ter uma simulação válida,{' '}
                  <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
                    entre em contato com um de nossos corretores
                  </a>
                  . Nossa equipe está pronta para orientar você!
                </p>
              </aside>
            </div>
          </div>
        </section>

        <section id="como-a-conta-e-feita" style={{ background: '#fff', padding: '72px 24px', scrollMarginTop: 80 }}>
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <p style={S.eyebrow}>Transparência</p>
            <h2 style={S.h2}>Como a conta é feita</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: '24px 36px' }}>
              {COMO_A_CONTA_E_FEITA.map((item) => (
                <div key={item.titulo}>
                  <h3 style={{ fontSize: 16.5, fontWeight: 600, color: '#15241c', margin: '0 0 6px' }}>{item.titulo}</h3>
                  <p style={{ ...S.texto, fontSize: 15 }}>{item.texto}</p>
                </div>
              ))}
            </div>
            <p style={{ ...S.texto, marginTop: 30, maxWidth: 760, fontSize: 15 }}>
              A parcela segue a tabela SAC: começa maior e cai todo mês. Os valores saem arredondados para baixo, em
              milhares de reais, e não incluem seguros, tarifas, TR nem os custos da compra.
            </p>
          </div>
        </section>

        <section style={{ padding: '72px 24px' }}>
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <p style={S.eyebrow}>Minha Casa, Minha Vida</p>
            <h2 style={S.h2}>Faixas de renda, juros e valor do imóvel</h2>
            <div style={{ overflowX: 'auto', background: '#fff', borderRadius: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14.5, color: '#15241c', fontVariantNumeric: 'tabular-nums' }}>
                <caption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                  Juros ao ano e valor máximo do imóvel por faixa de renda do Minha Casa, Minha Vida no Sudeste
                </caption>
                <thead>
                  <tr style={{ background: 'rgba(21,36,28,.04)' }}>
                    {['Faixa', 'Renda bruta até', 'Juros com 3 anos de FGTS', 'Juros sem', 'Imóvel de até'].map((t) => (
                      <th key={t} scope="col" style={{ ...S.celula, fontSize: 12.5, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase', color: '#3f6249' }}>
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {LINHAS_MCMV.map((l) => (
                    <tr key={l.rendaAte}>
                      <th scope="row" style={{ ...S.celula, fontWeight: 600 }}>
                        {nomeDaFaixa(l.nome)}
                      </th>
                      <td style={S.celula}>{emReais(l.rendaAte)}</td>
                      <td style={S.celula}>{emPercentual(l.taxaCotista)}</td>
                      <td style={S.celula}>{emPercentual(l.taxaNaoCotista)}</td>
                      <td style={S.celula}>
                        {l.tetoMinimo ? `${emMilhares(l.tetoMinimo)} a ${emMilhares(l.tetoDoImovel ?? 0)}` : emMilhares(l.tetoDoImovel ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ ...S.texto, fontSize: 13.5, marginTop: 16, maxWidth: 860 }}>
              Fonte: Ministério das Cidades, valores do Sul, Sudeste e Centro-Oeste, conferidos em {conferidoEm}. Nas
              Faixas 1 e 2, o valor máximo do imóvel depende da cidade, e o programa pode dar desconto de até{' '}
              {emMilhares(FAIXA_1.subsidioAte ?? 0)}. Acima de {emReais(FAIXA_4.rendaAte)} de renda, o financiamento
              segue a taxa de mercado da Caixa: {TAXA_DE_MERCADO} ao ano em {TAXA_DE_MERCADO_DA_CAIXA.mes}, segundo o
              Banco Central.
            </p>
          </div>
        </section>

        <section style={{ background: '#fff', padding: '72px 24px' }}>
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <p style={S.eyebrow}>Poder de compra</p>
            <h2 style={S.h2}>Como chegar a um imóvel maior</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: '24px 36px' }}>
              {PODER_DE_COMPRA.map((item) => (
                <div key={item.titulo}>
                  <h3 style={{ fontSize: 16.5, fontWeight: 600, color: '#15241c', margin: '0 0 6px' }}>{item.titulo}</h3>
                  <p style={{ ...S.texto, fontSize: 15 }}>{item.texto}</p>
                </div>
              ))}
            </div>
            <p style={{ ...S.texto, marginTop: 30, maxWidth: 760, fontSize: 15 }}>
              Para comparar as propostas dos bancos, veja o guia{' '}
              <Link href="/lotus-blog/como-financiar-o-primeiro-imovel" style={{ color: '#1d3a2c', fontWeight: 600 }}>
                como financiar a compra do seu primeiro imóvel
              </Link>{' '}
              ou simule direto nos{' '}
              <Link href="/lotus-simuladores" style={{ color: '#1d3a2c', fontWeight: 600 }}>
                simuladores dos bancos
              </Link>
              .
            </p>
          </div>
        </section>

        <section style={{ padding: '72px 24px' }}>
          <div style={{ maxWidth: 820, margin: '0 auto' }}>
            <h2 style={S.h2}>Perguntas sobre o simulador</h2>
            {/* <details> deixa a resposta no HTML, escondida pelo navegador, sem JavaScript. */}
            {PERGUNTAS.map((p) => (
              <details key={p.q} style={{ borderBottom: '1px solid rgba(21,36,28,.12)', padding: '18px 0' }}>
                <summary style={{ fontSize: 16.5, fontWeight: 500, color: '#15241c', cursor: 'pointer' }}>{p.q}</summary>
                <p style={{ ...S.texto, fontSize: 15, marginTop: 12 }}>{p.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section style={{ background: '#1d3a2c', padding: '72px 24px', textAlign: 'center' }}>
          <h2 style={{ ...S.h2, color: '#f7f2e8', margin: '0 0 14px' }}>Prefere simular com um especialista?</h2>
          <p style={{ ...S.texto, color: 'rgba(247,242,232,.8)', margin: '0 auto 26px', maxWidth: 560 }}>
            Um especialista da Lotus faz a conta com os seus números e compara as condições dos bancos com você, junto
            dos correspondentes bancários parceiros, sem custo adicional.
          </p>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', background: '#cdab6e', color: '#15241c', fontWeight: 600, fontSize: 15.5, padding: '14px 28px', borderRadius: 40, textDecoration: 'none' }}>
            Quero simular com um especialista
          </a>
        </section>
      </main>

      <RodapeDoPortal />
    </>
  );
}
