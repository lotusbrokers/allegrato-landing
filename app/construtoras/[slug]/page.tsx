import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import LotusHeader from '@/components/LotusHeader';
import RodapeLotus from '@/components/RodapeLotus';
import CardEmpreendimento from '@/components/CardEmpreendimento';
import { getLancamentosList, isListItemApresentavel, type LancamentoListItem } from '@/lib/lancamentos';
import {
  agruparPorConstrutora,
  comCuradasSemLancamento,
  construtoraPorSlug,
  construtoraPorSlugParecido,
} from '@/lib/construtoras-paginas';
import { conteudoDaConstrutora, curadasSemLancamento, logoClaroDaConstrutora } from '@/lib/construtoras-conteudo';
import { getBairro } from '@/lib/bairros';
import { IMAGEM_COMPARTILHAMENTO } from '@/lib/site';
import { girar } from '@/lib/girar';
import { imagemOtimizada } from '@/lib/imagem-otimizada';

export const revalidate = 3600;

/**
 * Caixas do logo no hero.
 *
 * Duas medidas porque as marcas chegam em dois formatos, e a mesma caixa não
 * serve para os dois: a horizontal é larga e baixa, a empilhada é alta e
 * estreita. As duas têm área parecida (~28.000px²), então as marcas pesam
 * igual na página, que é o que importa.
 *
 * Quem usa a empilhada declara `logoVertical` em lib/construtoras-conteudo.ts.
 */
const AJUSTE = { width: 'auto', height: 'auto', display: 'block' } as const;
const CAIXA_HERO = { maxHeight: 104, maxWidth: 320, ...AJUSTE } as const;
const CAIXA_HERO_EMPILHADA = { maxHeight: 230, maxWidth: 170, ...AJUSTE } as const;

/** Os parágrafos do "Sobre" e do "em Jundiaí". */
const PARAGRAFO = {
  fontSize: 16.5, color: '#3f6249', fontWeight: 300, lineHeight: 1.65, margin: '0 0 16px', maxWidth: 760,
} as const;

/** Texto que o leitor de tela e o buscador leem, sem aparecer (o padrão "sr-only"). */
const FORA_DA_VISTA = {
  position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap',
} as const;

/**
 * A capa atrás do hero, no verde da Lotus.
 *
 * A foto entra dessaturada e com pouca opacidade sobre o `#15241c` da seção:
 * o que sobra é a imagem em tom verde, não uma foto colorida por baixo de um
 * véu. Serve à leitura — o logo por cima é branco, e uma capa colorida
 * disputava atenção com ele, além de deixar manchas claras onde o branco
 * sumia.
 *
 * 0,3 mantém o ponto mais claro possível em torno de 30% de luminância, com
 * folga de contraste para o branco em qualquer foto.
 */
const CAPA_EM_VERDE = {
  position: 'absolute', inset: 0, width: '100%', height: '100%',
  objectFit: 'cover', filter: 'grayscale(1)', opacity: 0.3,
} as const;

/**
 * As construtoras vêm do banco, então a lista de rotas também.
 *
 * Sem `.catch` de propósito. Com o Supabase fora, getLancamentosList lança em
 * produção (lib/falha-do-banco.ts) e o Next segue servindo a página anterior.
 * Engolindo o erro, a lista ficava só com as construtoras dos cards do código:
 * as outras caíam no notFound() abaixo e o 404 ficava 1 h no cache (MRV, Trend
 * Canadá, REM, Sebel, Manduca, Applausi e VVC, em 21/12/2026; as mesmas e a
 * Auten, em 22/12). Quando o banco voltava, a página ainda passava mais 1 h com
 * o título, o canonical e o `noindex` da página não encontrada: a regeneração
 * lê o 404 da versão velha.
 */
async function todas() {
  const lancamentos = (await getLancamentosList()).filter(isListItemApresentavel);
  return comCuradasSemLancamento(agruparPorConstrutora(lancamentos), curadasSemLancamento());
}

export async function generateStaticParams() {
  return (await todas()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = construtoraPorSlug(await todas(), slug);
  if (!c) return { title: 'Construtora não encontrada | Lotus Brokers' };

  const quantos = c.lancamentos.length;
  const cidades = [...new Set(c.lancamentos.map((l) => l.city).filter(Boolean))].join(', ');
  const url = `https://www.lotusbrokers.com.br/construtoras/${c.slug}`;
  const descricao =
    quantos > 0
      ? `${quantos} ${quantos === 1 ? 'empreendimento' : 'empreendimentos'} da ${c.nome}` +
        `${cidades ? ` em ${cidades}` : ''} com acompanhamento da Lotus Brokers. Veja plantas, condições e fale com um especialista.`
      : conteudoDaConstrutora(c.slug)?.emJundiai
        ? `Conheça a ${c.nome}, construtora parceira da Lotus Brokers: história, diferenciais e o que ela constrói em Jundiaí.`
        : `Conheça a ${c.nome}, construtora parceira da Lotus Brokers em Jundiaí e região: história, números e diferenciais.`;

  // "Lançamentos da X em Jundiaí": a busca de quem procura a construtora na
  // cidade (Radar C9, 12/11/2026). Sem lançamento, fica o nome com a região.
  const onde = cidades || 'Jundiaí';
  return {
    title:
      quantos > 0
        ? `Lançamentos da ${c.nome} em ${onde} | Lotus Brokers`
        : `${c.nome}, construtora em Jundiaí e região | Lotus Brokers`,
    description: descricao,
    alternates: { canonical: url },
    openGraph: {
      siteName: 'Lotus Brokers',
      type: 'website',
      url,
      title: `${c.nome} | Lotus Brokers`,
      description: descricao,
      images: [c.capa?.img ?? IMAGEM_COMPARTILHAMENTO],
    },
    twitter: { card: 'summary_large_image' },
  };
}

/**
 * Perguntas e respostas sobre os empreendimentos da construtora que a Lotus
 * acompanha.
 *
 * Diferente do "Sobre", que só existe quando a Lotus envia o texto da empresa,
 * isto sai dos próprios lançamentos: nome, bairro, cidade, fase e preço. Vale
 * para toda construtora sem afirmar nada sobre ela que o portal não tenha como
 * sustentar. Construtora com um empreendimento só mostrava pouco mais que o
 * card (menos de 100 palavras na página), e página assim costuma ficar fora do
 * Google.
 *
 * Pergunta sem dado para responder não entra.
 */
type Pergunta = {
  pergunta: string;
  /** Texto corrido: vai para o JSON-LD e para a tela quando não há `itens`. */
  resposta: string;
  /** Na tela, a primeira resposta vira lista com link para cada landing. */
  itens?: { nome: string; href: string | null; detalhe: string }[];
};

const emLista = (nomes: string[]) =>
  nomes.length <= 1 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;

function perguntasDaConstrutora(nome: string, lancamentos: LancamentoListItem[]): Pergunta[] {
  if (lancamentos.length === 0) return [];
  const perguntas: Pergunta[] = [];

  const itens = lancamentos.map((l) => ({
    nome: l.name,
    href: l.href,
    detalhe: [[l.neighborhood, l.city].filter(Boolean).join(', '), l.specs].filter(Boolean).join(' · '),
  }));
  perguntas.push({
    pergunta: `Quais empreendimentos da ${nome} a Lotus acompanha?`,
    resposta:
      `${lancamentos.length === 1 ? 'Um empreendimento' : `${lancamentos.length} empreendimentos`}: ` +
      itens.map((i) => (i.detalhe ? `${i.nome}, ${i.detalhe}` : i.nome)).join('; ') +
      '.',
    itens,
  });

  const comFase = lancamentos.filter((l) => l.stage);
  if (comFase.length > 0) {
    perguntas.push({
      pergunta: `Em que fase estão os empreendimentos da ${nome}?`,
      resposta: comFase.map((l) => `${l.name}: ${l.stage}`).join('. ') + '.',
    });
  }

  const comPreco = lancamentos.filter((l) => l.price);
  const semPreco = lancamentos.filter((l) => !l.price).map((l) => l.name);
  perguntas.push({
    pergunta: `Quanto custam os imóveis da ${nome}?`,
    resposta: [
      ...comPreco.map((l) => `${l.name}: ${l.price}.`),
      semPreco.length === lancamentos.length
        ? `Os valores são informados pelo especialista da Lotus, conforme a tabela vigente da ${nome}.`
        : semPreco.length > 0
          ? `Para ${emLista(semPreco)}, o valor é informado pelo especialista da Lotus, conforme a tabela vigente.`
          : '',
    ]
      .filter(Boolean)
      .join(' '),
  });

  perguntas.push({
    pergunta: `Como falar com a Lotus sobre a ${nome}?`,
    resposta:
      'Pelo WhatsApp (11) 92614-3393 ou pelo formulário na página de cada empreendimento. O especialista do ' +
      'Squad Lançamentos acompanha visitas, simulações de financiamento e propostas.',
  });
  return perguntas;
}

export default async function ConstrutoraPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lista = await todas();
  const c = construtoraPorSlug(lista, slug);
  if (!c) {
    // Grafia antiga do nome no dash (fa-oliva → f-a-oliva): 308 para a atual.
    const atual = construtoraPorSlugParecido(lista, slug);
    if (atual) permanentRedirect(`/construtoras/${atual.slug}`);
    notFound();
  }

  // "Outras construtoras": as 4 que vêm depois desta na lista, dando a volta
  // (lib/girar). Até 06/11/2026 as páginas de construtora só recebiam link do
  // índice /construtoras e ficavam em "Detectada, mas não indexada".
  const aqui = lista.findIndex((x) => x.slug === c.slug);
  const outras = girar(lista, aqui + 1)
    .filter((x) => x.slug !== c.slug)
    .slice(0, 4);

  // Construtora sem lançamento acompanhado ("página fraca" na auditoria de SEO
  // de 11/2026: Emccamp, Grupo Zarin e VIC Engenharia): três lançamentos de
  // outras construtoras, em roda, para a página não terminar sem caminho.
  const todosOsLancamentos = lista.flatMap((x) => x.lancamentos);
  const vitrine =
    c.lancamentos.length > 0 || todosOsLancamentos.length === 0
      ? []
      : girar(todosOsLancamentos, (Math.max(aqui, 0) * 3) % todosOsLancamentos.length).slice(0, 3);

  const cidades = [...new Set(c.lancamentos.map((l) => l.city).filter(Boolean))];
  const sobre = conteudoDaConstrutora(c.slug);
  const guiaDaObra = sobre?.emJundiai ? getBairro(sobre.emJundiai.guia) : undefined;

  // O banner enviado pela Lotus vence a capa emprestada de um empreendimento.
  const fundoDoHero = sobre?.banner ?? c.capa?.img ?? null;
  // O logo fica no hero, no lugar do nome — o mesmo desenho em toda página da
  // seção. Quem ainda não tem versão clara da marca mantém o nome escrito, que
  // é o que sempre esteve ali.
  const logoDoHero = logoClaroDaConstrutora(c.slug);

  const SITE = 'https://www.lotusbrokers.com.br';
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: c.nome,
    url: `${SITE}/construtoras/${c.slug}`,
    ...(c.capa ? { image: c.capa.img } : {}),
    // Logo e descrição só entram quando a Lotus enviou — declarar campo vazio
    // seria pior do que não declarar.
    ...(sobre?.logo ? { logo: `${SITE}${sobre.logo}` } : {}),
    ...(sobre ? { description: sobre.paragrafos[0] } : {}),
    // makesOffer descreve o vínculo real que existe: os empreendimentos dela
    // acompanhados pela Lotus. Nada aqui é afirmação institucional sobre a
    // empresa, que o portal não tem como sustentar.
    makesOffer: c.lancamentos.map((l) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Residence', name: l.name },
    })),
  };

  const perguntas = perguntasDaConstrutora(c.nome, c.lancamentos);
  const ldPerguntas =
    perguntas.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: perguntas.map((p) => ({
            '@type': 'Question',
            name: p.pergunta,
            acceptedAnswer: { '@type': 'Answer', text: p.resposta },
          })),
        }
      : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {ldPerguntas && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldPerguntas) }} />}
      <LotusHeader active="lancamentos" />

      <main style={{ background: '#f7f2e8' }}>
        {/* ---------------- Hero ---------------- */}
        {/* O padding lateral fica na <section>, e não na caixa de 1280 — que é
            como as seções de baixo fazem. Com ele dentro da caixa, o conteúdo do
            hero começava 32px à direita do "Sobre" e dos cards, e a página
            inteira parecia torta. */}
        <section style={{ position: 'relative', background: '#15241c', overflow: 'hidden', padding: '0 32px' }}>
          {/* A capa é o LCP da página. Vinda do Supabase, chegava como o JPEG
              original; pelo otimizador sai em WebP na largura da tela, e com
              prioridade alta. */}
          {fundoDoHero && (
            <img
              {...imagemOtimizada(fundoDoHero)}
              sizes="100vw"
              fetchPriority="high"
              alt=""
              aria-hidden="true"
              style={CAPA_EM_VERDE}
            />
          )}
          <div style={{ position: 'relative', maxWidth: 1280, margin: '0 auto', padding: '86px 0 74px' }}>
            <Link
              href="/construtoras"
              target="_top"
              style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', color: '#b18a4a' }}
            >
              ← Construtoras
            </Link>
            {/* O logo ocupa o lugar do nome dentro do <h1>, e o nome vai junto em
                texto, fora da vista. Só com o alt, o título da página não tinha
                texto: a auditoria de SEO de 11/2026 leu "H1 vazio" nas 17
                construtoras. O alt fica vazio para o leitor de tela não ler o
                nome duas vezes. */}
            <h1 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(32px,4.6vw,56px)', color: '#f7f2e8', lineHeight: 1.05, margin: '18px 0 16px' }}>
              {logoDoHero ? (
                <>
                  <img
                    src={logoDoHero}
                    alt=""
                    style={sobre?.logoVertical ? CAIXA_HERO_EMPILHADA : CAIXA_HERO}
                  />
                  <span style={FORA_DA_VISTA}>{c.nome}</span>
                </>
              ) : (
                c.nome
              )}
            </h1>
            <p style={{ fontSize: 17, color: 'rgba(247,242,232,.8)', fontWeight: 300, lineHeight: 1.55, margin: 0, maxWidth: 680 }}>
              {c.lancamentos.length > 0 ? (
                <>
                  {c.lancamentos.length} {c.lancamentos.length === 1 ? 'empreendimento acompanhado' : 'empreendimentos acompanhados'} pela Lotus
                  {cidades.length > 0 && ` em ${cidades.join(', ')}`}.
                </>
              ) : (
                'Construtora parceira da Lotus Brokers em Jundiaí e região.'
              )}
            </p>
            {/* Só creditamos a foto quando ela é a capa emprestada de um
                empreendimento. O banner enviado pela construtora não precisa —
                e dizer "Foto: Allegrato" sobre o banner dela seria errado. */}
            {!sobre?.banner && c.capa && (
              <div style={{ fontSize: 12, color: 'rgba(247,242,232,.5)', marginTop: 14 }}>
                Foto: {c.capa.empreendimento}
              </div>
            )}
          </div>
        </section>

        {/* ---------------- Sobre a construtora ----------------
            Só existe quando a Lotus enviou o texto (lib/construtoras-conteudo.ts).
            Sem ele a página segue direto para os lançamentos, sem deixar buraco
            nem preencher com texto genérico. */}
        {sobre && (
          <section style={{ padding: '74px 32px 10px' }}>
            {/* 1280 como o hero e a grade de lançamentos. Com 1000 o texto
                começava 140px à direita dos dois, e a página parecia
                desalinhada. A medida de leitura continua curta pelo maxWidth
                dos parágrafos, não pelo do container. */}
            <div style={{ maxWidth: 1280, margin: '0 auto' }}>
              {/* Sem logo aqui: ele já está no hero, e repeti-lo duas telas
                  abaixo é a mesma marca duas vezes na mesma página. */}
              <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(26px,3.2vw,38px)', color: '#15241c', lineHeight: 1.1, margin: '0 0 22px' }}>
                Sobre a {c.nome}
              </h2>

              {sobre.paragrafos.map((t, i) => (
                <p key={i} style={PARAGRAFO}>
                  {t}
                </p>
              ))}

              {sobre.numeros && sobre.numeros.length > 0 && sobre.numerosTitulo && (
                <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase', color: '#b18a4a', marginTop: 34 }}>
                  {sobre.numerosTitulo}
                </div>
              )}
              {sobre.numeros && sobre.numeros.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))',
                    gap: 20,
                    margin: sobre.numerosTitulo ? '14px 0 34px' : '34px 0',
                    padding: '30px 0',
                    borderTop: '1px solid rgba(21,36,28,.12)',
                    borderBottom: '1px solid rgba(21,36,28,.12)',
                  }}
                >
                  {sobre.numeros.map((n) => (
                    <div key={n.rotulo}>
                      <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(30px,3.4vw,42px)', color: '#b18a4a', lineHeight: 1 }}>
                        {n.valor}
                      </div>
                      <div style={{ fontSize: 13.5, color: '#3f6249', marginTop: 8, letterSpacing: '.02em' }}>{n.rotulo}</div>
                    </div>
                  ))}
                </div>
              )}

              {sobre.lista && sobre.lista.itens.length > 0 && (
                <div style={{ margin: '30px 0 34px' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase', color: '#b18a4a', marginBottom: 16 }}>
                    {sobre.lista.titulo}
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 9, listStyle: 'disc', maxWidth: 760 }}>
                    {/* Como no FAQ: quando o item traz "Termo — explicação", o
                        termo vem destacado. Item sem travessão sai inteiro. */}
                    {sobre.lista.itens.map((item) => {
                      const corte = item.indexOf(' — ');
                      const termo = corte > 0 ? item.slice(0, corte) : null;
                      const resto = corte > 0 ? item.slice(corte) : item;
                      return (
                        <li key={item} style={{ fontSize: 16.5, color: '#3f6249', fontWeight: 300, lineHeight: 1.65 }}>
                          {termo && <strong style={{ fontWeight: 600, color: '#15241c' }}>{termo}</strong>}
                          {resto}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {sobre.paragrafosFinais?.map((t, i) => (
                <p key={i} style={PARAGRAFO}>
                  {t}
                </p>
              ))}

              {sobre.emJundiai && (
                <>
                  <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(26px,3.2vw,38px)', color: '#15241c', lineHeight: 1.1, margin: '48px 0 22px' }}>
                    A {c.nome} em Jundiaí
                  </h2>
                  {sobre.emJundiai.paragrafos.map((t, i) => (
                    <p key={i} style={PARAGRAFO}>
                      {t}
                    </p>
                  ))}
                  {guiaDaObra && (
                    <Link
                      href={`/lotus-bairro/${guiaDaObra.slug}`}
                      target="_top"
                      style={{ fontSize: 16.5, color: '#15241c', fontWeight: 500, textDecoration: 'underline' }}
                    >
                      Guia do bairro {guiaDaObra.nome}, em {guiaDaObra.cidade}
                    </Link>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* ---------------- Lançamentos ----------------
            A única seção que sai do banco: o vínculo construtora → empreendimento
            do dashboard. O "Sobre" acima depende de texto enviado pela Lotus,
            porque esse cadastro não existe lá — ver lib/construtoras-conteudo.ts. */}
        {c.lancamentos.length > 0 && (
        <section style={{ padding: '70px 32px 90px' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(26px,3.2vw,38px)', color: '#15241c', lineHeight: 1.1, margin: '0 0 8px' }}>
              Lançamentos {c.nome}
            </h2>
            <p style={{ fontSize: 15, color: '#3f6249', fontWeight: 300, margin: '0 0 34px' }}>
              Empreendimentos desta construtora com acompanhamento da Lotus.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(310px,1fr))', gap: 24 }}>
              {c.lancamentos.map((l) => (
                <CardEmpreendimento key={l.id} item={l} />
              ))}
            </div>
          </div>
        </section>
        )}

        {vitrine.length > 0 && (
          <section style={{ padding: '70px 32px 90px' }}>
            <div style={{ maxWidth: 1280, margin: '0 auto' }}>
              <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(26px,3.2vw,38px)', color: '#15241c', lineHeight: 1.1, margin: '0 0 8px' }}>
                Lançamentos em Jundiaí e região
              </h2>
              <p style={{ fontSize: 15, color: '#3f6249', fontWeight: 300, margin: '0 0 34px' }}>
                A {c.nome} não tem lançamento acompanhado pela Lotus no momento. Veja outros que a Lotus acompanha.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(310px,1fr))', gap: 24 }}>
                {vitrine.map((l) => (
                  <CardEmpreendimento key={l.id} item={l} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ---------------- Perguntas ----------------
            Sai dos lançamentos, como a seção acima (ver perguntasDaConstrutora).
            Cada empreendimento citado leva para a própria landing. */}
        {perguntas.length > 0 && (
          <section style={{ padding: '0 32px 90px' }}>
            <div style={{ maxWidth: 1280, margin: '0 auto' }}>
              <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(26px,3.2vw,38px)', color: '#15241c', lineHeight: 1.1, margin: '0 0 26px' }}>
                Perguntas sobre a {c.nome}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 760 }}>
                {perguntas.map((p) => (
                  <div key={p.pergunta}>
                    <h3 style={{ fontFamily: "'Fraunces',serif", fontWeight: 400, fontSize: 20, color: '#15241c', lineHeight: 1.25, margin: '0 0 8px' }}>
                      {p.pergunta}
                    </h3>
                    {p.itens ? (
                      <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, listStyle: 'disc' }}>
                        {p.itens.map((i) => (
                          <li key={i.nome} style={{ fontSize: 16.5, color: '#3f6249', fontWeight: 300, lineHeight: 1.6 }}>
                            {i.href ? (
                              <Link href={i.href} target="_top" style={{ color: '#15241c', fontWeight: 500, textDecoration: 'underline' }}>
                                {i.nome}
                              </Link>
                            ) : (
                              <strong style={{ color: '#15241c', fontWeight: 500 }}>{i.nome}</strong>
                            )}
                            {i.detalhe && ` · ${i.detalhe}`}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: 16.5, color: '#3f6249', fontWeight: 300, lineHeight: 1.65, margin: 0 }}>{p.resposta}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ---------------- CTA ---------------- */}
        <section style={{ background: '#ece2cf', padding: '80px 32px' }}>
          <div style={{ maxWidth: 1000, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(24px,3vw,36px)', color: '#15241c', lineHeight: 1.12, margin: '0 0 14px' }}>
              Quer conhecer um empreendimento da {c.nome}?
            </h2>
            <p style={{ fontSize: 16.5, color: '#3f6249', fontWeight: 300, lineHeight: 1.6, margin: '0 0 28px' }}>
              O especialista do Squad Lançamentos analisa incorporadora, projeto, memorial e fluxo de pagamento antes de
              recomendar. Fale com ele antes de decidir.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href={
                  'https://wa.me/5511926143393?text=' +
                  encodeURIComponent(`Olá! Quero conhecer os empreendimentos da ${c.nome}.`)
                }
                target="_blank"
                rel="noopener"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#b18a4a',
                  color: '#15241c',
                  fontWeight: 600,
                  fontSize: 15,
                  padding: '14px 26px',
                  borderRadius: 40,
                }}
              >
                Falar com um especialista
              </a>
              <Link
                href="/lotus-lancamentos"
                target="_top"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'transparent',
                  color: '#15241c',
                  fontWeight: 600,
                  fontSize: 15,
                  padding: '13px 25px',
                  border: '1px solid rgba(21,36,28,.25)',
                  borderRadius: 40,
                }}
              >
                Ver todos os lançamentos
              </Link>
            </div>
          </div>
        </section>

        {/* ---------------- Outras construtoras ---------------- */}
        {outras.length > 0 && (
          <section style={{ background: '#f7f2e8', padding: '64px 32px 80px' }}>
            <div style={{ maxWidth: 1000, margin: '0 auto' }}>
              <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 'clamp(22px,2.6vw,30px)', color: '#15241c', margin: '0 0 22px' }}>
                Outras construtoras
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', columnGap: 40 }}>
                {outras.map((o) => (
                  <Link
                    key={o.slug}
                    href={`/construtoras/${o.slug}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '16px 0',
                      borderBottom: '1px solid rgba(21,36,28,.1)',
                      color: '#15241c',
                      fontSize: 16,
                      fontWeight: 500,
                    }}
                  >
                    <span>{o.nome}</span>
                    <span style={{ fontSize: 13, color: '#8aa593' }}>→</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <RodapeLotus />
    </>
  );
}
