import Link from 'next/link';
import type { ReactNode } from 'react';
import { bairroNaFrase, getBairro } from '@/lib/bairros';
import { imagemOtimizada, LARGURAS_CAPA_EM_TELA_CHEIA } from '@/lib/imagem-otimizada';
import LotusHeader from './LotusHeader';
import RodapeLotus from './RodapeLotus';
import s from './TourJundiai.module.css';

/**
 * /tour-jundiai: a cidade em seis paradas, para quem vem de São Paulo.
 *
 * Fonte: "Tour Jundiaí: rascunho da página e dos posts", da Lotus, de
 * 31/12/2026. Textos e ordem são os do rascunho. O que mudou na conferência:
 *  - trem: desde 28/08/2025 a Linha 7-Rubi termina na Palmeiras-Barra Funda, e
 *    para a Luz é preciso trocar de trem (o rascunho dizia "Estação da Luz");
 *  - água e esgoto: os percentuais são os da Prefeitura, cada um com o seu nome;
 *  - colégios: saiu o "mais citados", que não tinha fonte;
 *  - Hospital São Vicente: "urgência, emergência e alta complexidade", como a
 *    Prefeitura descreve.
 * As fontes estão no fim da página (FONTES). As três ilustrações foram
 * desenhadas para a série e são também as capas dos posts.
 */

const FALAR_COM_A_LIA = `https://wa.me/5511926143393?text=${encodeURIComponent(
  'Olá! Vim pelo Tour Jundiaí e quero ajuda para escolher o bairro.',
)}`;

/** As distâncias do perfil da cidade, no site da Prefeitura. */
const PLACAS = [
  {
    titulo: 'Via Anhanguera',
    sigla: 'SP 330',
    destinos: [
      { lugar: 'São Paulo', km: 49 },
      { lugar: 'Campinas', km: 37 },
    ],
  },
  {
    titulo: 'Aeroportos',
    destinos: [
      { lugar: 'Viracopos', km: 30 },
      { lugar: 'Congonhas', km: 55 },
      { lugar: 'Guarulhos', km: 80 },
    ],
  },
];

const ROTEIRO = [
  { id: 'como-se-chega', titulo: 'Como se chega' },
  { id: 'como-se-vive', titulo: 'Como se vive' },
  { id: 'onde-se-estuda', titulo: 'Onde se estuda' },
  { id: 'onde-se-cuida-da-saude', titulo: 'Onde se cuida da saúde' },
  { id: 'onde-se-passeia', titulo: 'Onde se passeia' },
  { id: 'em-que-bairro-morar', titulo: 'Em que bairro morar' },
];

const NUMEROS = [
  { valor: '443.221', texto: 'moradores, no Censo de 2022.' },
  {
    valor: '2º lugar',
    texto: 'em qualidade de vida entre os 5.570 municípios do país, no Índice de Progresso Social (IPS) Brasil 2026.',
  },
  { valor: '1º lugar', texto: 'em Fundamentos do Bem-Estar, um dos três grupos de indicadores do mesmo índice.' },
  {
    valor: '99,19%',
    texto: 'de coleta e tratamento de esgoto, com 99,65% de abastecimento de água, segundo a Prefeitura.',
  },
];

const PASSEIOS = [
  {
    titulo: 'Serra do Japi',
    ilustracao: '/tour-jundiai/serra-do-japi.svg',
    alt: 'Ilustração da Serra do Japi ao nascer do sol, com uma trilha que sobe pela mata e duas araucárias',
    texto:
      'É a vizinha mais famosa da cidade: 354 km² de Mata Atlântica entre Jundiaí, Cabreúva, Pirapora do Bom Jesus e Cajamar, reconhecidos pela UNESCO em 1992 como parte da Reserva da Biosfera da Mata Atlântica. Dentro dela fica a Reserva Biológica Municipal, criada em 1991, com cerca de 2 mil hectares e visitas monitoradas nos fins de semana e feriados.',
    href: '/lotus-blog/serra-do-japi-como-visitar',
    chamada: 'Veja as trilhas e como agendar a visita',
  },
  {
    titulo: 'Rota da Uva',
    ilustracao: '/tour-jundiai/rota-da-uva.svg',
    alt: 'Ilustração de uma estrada entre parreiras que leva a uma adega, com um cacho de uva rosada em primeiro plano',
    texto:
      'Nos bairros do Caxambu, Toca, Roseira e Colônia, a paisagem vira rural: adegas de família, restaurantes campestres, barracas de fruta e sítios. O acesso é pela Rodovia João Cereser ou, por dentro da cidade, pela Avenida Comendador Antonio Borin. Em janeiro, a Festa da Uva reúne a cidade em torno da colheita, no Parque da Uva.',
    href: '/lotus-blog/rota-da-uva-jundiai',
    chamada: 'Monte o seu domingo na Rota da Uva',
  },
  {
    titulo: 'Hopi Hari e Wet’n Wild',
    ilustracao: '/tour-jundiai/parques.svg',
    alt: 'Ilustração de uma roda-gigante, uma montanha-russa e um toboágua ao lado da rodovia, no fim da tarde',
    texto:
      'Os dois parques ficam lado a lado no km 72 da Rodovia dos Bandeirantes, entre Vinhedo e Itupeva. O Hopi Hari é parque de diversões; o Wet’n Wild é parque aquático. Para quem mora em Jundiaí ou Itupeva, é programa de um dia, sem pegar estrada longa.',
    href: '/lotus-blog/hopi-hari-wet-n-wild-perto-de-jundiai-e-itupeva',
    chamada: 'Veja a distância de cada bairro até os parques',
  },
];

/** Cada perfil leva aos guias de bairro (slugs de lib/bairros.ts). */
const PERFIS: { perfil: string; guias: string[]; busca?: { texto: string; href: string } }[] = [
  { perfil: 'Para quem quer tudo por perto', guias: ['anhangabau', 'centro-jundiai'] },
  { perfil: 'Para quem quer casa e condomínio', guias: ['eloy-chaves', 'malota'] },
  { perfil: 'Para quem procura lançamento', guias: ['medeiros', 'engordadouro'] },
  { perfil: 'Para quem quer vida mais rural', guias: ['caxambu'] },
  {
    perfil: 'Para quem olha para Itupeva',
    guias: ['centro-itupeva', 'nova-monte-serrat', 'residencial-sao-venancio', 'jardim-primavera-itupeva'],
    busca: { texto: 'Casas à venda em Itupeva', href: '/lotus-busca?tipo=Casa&cidade=Itupeva' },
  },
];

const CONTINUE = [
  { texto: 'Todos os guias de bairro', href: '/lotus-bairro' },
  { texto: 'Imóveis em Jundiaí', href: `/lotus-busca?cidade=${encodeURIComponent('Jundiaí')}` },
  { texto: 'Lançamentos', href: '/lotus-lancamentos' },
];

const NOTICIAS_DA_PREFEITURA = 'https://jundiai.sp.gov.br/noticias';
const FONTES = [
  { texto: 'Prefeitura de Jundiaí: perfil da cidade', href: 'https://jundiai.sp.gov.br/a-cidade/perfil/' },
  {
    texto: 'Prefeitura: IPS Brasil 2026',
    href: `${NOTICIAS_DA_PREFEITURA}/2026/05/20/jundiai-e-a-2a-melhor-cidade-do-brasil-em-qualidade-de-vida-e-lidera-ranking-nacional-de-bem-estar/`,
  },
  {
    texto: 'Prefeitura: Hospital São Vicente',
    href: `${NOTICIAS_DA_PREFEITURA}/2026/12/18/hospital-sao-vicente-apresenta-planejamento-estrategico-com-foco-na-ampliacao-e-qualificacao-da-assistencia/`,
  },
  {
    texto: 'Prefeitura: Hospital Universitário',
    href: `${NOTICIAS_DA_PREFEITURA}/2025/11/13/prefeitura-fortalece-integracao-entre-hsvp-e-hu-para-ampliar-qualidade-do-atendimento-em-jundiai/`,
  },
  { texto: 'Fundação Serra do Japi', href: 'https://serradojapi.jundiai.sp.gov.br/' },
  { texto: 'Rota da Uva', href: 'https://rotasturisticas.jundiai.sp.gov.br/uva/' },
  {
    texto: 'Tribuna de Jundiaí: Linha 7-Rubi',
    href: 'https://tribunadejundiai.com.br/cidades/jundiai/fim-servico-710-cptm-linha-7-rubi/',
  },
];

/** Uma parada do tour. O número acompanha a leitura, preso à estrada (CSS: .marco). */
function Parada({ indice, children }: { indice: number; children: ReactNode }) {
  const { id, titulo } = ROTEIRO[indice];
  return (
    <li id={id} className={s.parada}>
      <span className={s.trilho} aria-hidden="true">
        <span className={s.marco}>
          <small>Parada</small>
          {indice + 1}
        </span>
      </span>
      <h2>{titulo}</h2>
      {children}
    </li>
  );
}

export default function TourJundiai() {
  return (
    <div className={s.pagina}>
      <LotusHeader active="bairros" maxWidth={1200} />

      <main>
        <div className={s.abertura}>
          <div className={s.chamada}>
            <p className={s.rotulo}>Tour Jundiaí</p>
            <h1>
              Morar em Jundiaí: <span>um tour pela cidade para quem vem de São Paulo</span>
            </h1>
            <p>
              Trocar São Paulo por Jundiaí costuma começar com uma conta simples: quanto tempo da semana vai para o
              trânsito e quanto sobra para a família.
            </p>
            <div className={s.acoes}>
              <a href={`#${ROTEIRO[0].id}`} className={s.botao}>Começar o tour</a>
              <a href={FALAR_COM_A_LIA} target="_blank" rel="noopener" className={s.botaoVazado}>
                Falar com a Lia no WhatsApp
              </a>
            </div>
          </div>

          <div className={s.cidade}>
            <img
              {...imagemOtimizada('/tour-jundiai/jundiai.jpg', LARGURAS_CAPA_EM_TELA_CHEIA)}
              sizes="(max-width: 900px) 100vw, 55vw"
              alt="Vista aérea de Jundiaí, com a rodovia em primeiro plano e os prédios ao fundo"
              width={1280}
              height={906}
              fetchPriority="high"
            />
            <div className={s.placas} role="group" aria-label="Distâncias a partir de Jundiaí">
              {PLACAS.map((placa) => (
                <div key={placa.titulo} className={s.placa}>
                  <p>
                    {placa.sigla && <b>{placa.sigla}</b>}
                    {placa.titulo}
                  </p>
                  <dl>
                    {placa.destinos.map((destino) => (
                      <div key={destino.lugar}>
                        <dt>{destino.lugar}</dt>
                        <dd>{destino.km} km</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={s.estrada}>
          <span className={s.reta} aria-hidden="true" />
          <svg className={s.curva} viewBox="0 0 120 120" aria-hidden="true">
            <path d="M120 22A98 98 0 0 0 22 120" className={s.asfalto} />
            <path d="M120 22A98 98 0 0 0 22 120" className={s.faixa} />
          </svg>

          <div className={s.partida}>
            <p>
              Jundiaí fica a 49&nbsp;km da capital pela Via Anhanguera e a 37&nbsp;km de Campinas. É perto o bastante para manter o
              trabalho e os vínculos em São Paulo, e longe o bastante para a rotina mudar.
            </p>
            <nav aria-label="Paradas do tour">
              <p>Este tour mostra a cidade em seis paradas:</p>
              <ol>
                {ROTEIRO.map((parada) => (
                  <li key={parada.id}>
                    <a href={`#${parada.id}`}>{parada.titulo}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>

          <ol className={s.paradas}>
            <Parada indice={0}>
              <dl className={s.linhas}>
                <div>
                  <dt>De carro</dt>
                  <dd>Duas rodovias ligam Jundiaí à capital: a Anhanguera (SP&nbsp;330) e a Bandeirantes (SP&nbsp;348).</dd>
                </div>
                <div>
                  <dt>De trem</dt>
                  <dd>
                    A Linha 7-Rubi liga a Estação Jundiaí à Palmeiras-Barra Funda, em São Paulo, onde há conexão com o
                    metrô. Para a Estação da Luz, é preciso trocar de trem.
                  </dd>
                </div>
                <div>
                  <dt>De avião</dt>
                  <dd>
                    Viracopos, em Campinas, é o aeroporto com voos regulares mais próximo, a 30&nbsp;km. Congonhas fica a 55&nbsp;km
                    e Guarulhos, a 80&nbsp;km.
                  </dd>
                </div>
              </dl>
            </Parada>

            <Parada indice={1}>
              <dl className={`${s.linhas} ${s.numeros}`}>
                {NUMEROS.map((numero) => (
                  <div key={numero.valor}>
                    <dt>{numero.valor}</dt>
                    <dd>{numero.texto}</dd>
                  </div>
                ))}
              </dl>
              <p>
                O que isso quer dizer no dia a dia: serviços que funcionam, ruas cuidadas e áreas verdes por perto. Veja{' '}
                <Link href="/lotus-blog/jundiai-segunda-melhor-cidade-qualidade-de-vida">
                  o que o índice mediu em Jundiaí
                </Link>
                .
              </p>
            </Parada>

            <Parada indice={2}>
              <p>
                A cidade tem rede pública e particular em todas as etapas, do infantil ao superior. No ensino superior, a
                referência local é a Faculdade de Medicina de Jundiaí (FMJ).
              </p>
              <p>
                Entre os colégios particulares estão Divina Providência, Leonardo da Vinci, Colégio Ser! e São Vicente de
                Paulo. Os <Link href="/lotus-bairro">guias de bairro</Link> mostram as escolas que ficam por perto.
              </p>
            </Parada>

            <Parada indice={3}>
              <dl className={s.linhas}>
                <div>
                  <dt>Hospital de Caridade São Vicente de Paulo</dt>
                  <dd>
                    Referência regional em urgência, emergência e alta complexidade, com mais de 120 anos de história. Fica
                    no <Link href="/lotus-bairro/centro-jundiai">Centro</Link>.
                  </dd>
                </div>
                <div>
                  <dt>Hospital Universitário (HU)</dt>
                  <dd>
                    Ligado à FMJ, é a referência materno-infantil da região, no{' '}
                    <Link href="/lotus-bairro/jardim-messina">Jardim Messina</Link>.
                  </dd>
                </div>
                <div>
                  <dt>Rede particular</dt>
                  <dd>A cidade conta com hospitais como Unimed, Pitangueiras, Santa Elisa e Paulo Sacramento.</dd>
                </div>
              </dl>
            </Parada>

            <Parada indice={4}>
              <div className={s.passeios}>
                {PASSEIOS.map((passeio) => (
                  <article key={passeio.href}>
                    <img src={passeio.ilustracao} alt={passeio.alt} width={1600} height={1000} loading="lazy" />
                    <div>
                      <h3>{passeio.titulo}</h3>
                      <p>{passeio.texto}</p>
                      <Link href={passeio.href} className={s.seguir}>{passeio.chamada}</Link>
                    </div>
                  </article>
                ))}
              </div>
            </Parada>

            <Parada indice={5}>
              <p>
                Não existe o melhor bairro, existe o bairro certo para cada momento. A Lotus tem um guia para cada um,
                escrito por quem conhece as ruas:
              </p>
              <ul className={s.perfis}>
                {PERFIS.map(({ perfil, guias, busca }) => (
                  <li key={perfil}>
                    <h3>{perfil}</h3>
                    <div>
                      {guias.map((slug) => {
                        const guia = getBairro(slug);
                        return (
                          guia && (
                            <Link key={slug} href={`/lotus-bairro/${slug}`} className={s.saida}>
                              {bairroNaFrase(guia).nome}
                            </Link>
                          )
                        );
                      })}
                      {busca && <Link href={busca.href} className={s.seguir}>{busca.texto}</Link>}
                    </div>
                  </li>
                ))}
              </ul>
            </Parada>
          </ol>
        </div>

        <div className={s.chegada}>
          <img
            {...imagemOtimizada('/tour-jundiai/serra-do-japi-vista.jpg')}
            sizes="100vw"
            alt=""
            width={1280}
            height={453}
            loading="lazy"
          />
          <div>
            <h2>Escolher o bairro vem antes de escolher o imóvel.</h2>
            <p>
              Se você está saindo de São Paulo, conte para a Lia como é a rotina da sua família e ela indica por onde
              começar o tour.
            </p>
            <a href={FALAR_COM_A_LIA} target="_blank" rel="noopener" className={s.botao}>
              Falar com a Lia no WhatsApp
            </a>
            <nav aria-label="Continue no site">
              {CONTINUE.map((item) => (
                <Link key={item.href} href={item.href}>{item.texto}</Link>
              ))}
            </nav>
          </div>
        </div>

        <p className={s.fontes}>
          Fontes:{' '}
          {FONTES.map((fonte, i) => (
            <span key={fonte.href}>
              {i > 0 && ' · '}
              <a href={fonte.href} target="_blank" rel="noopener">{fonte.texto}</a>
            </span>
          ))}
        </p>
      </main>

      {/* O RodapeLotus entra neste <footer>, na largura do conteúdo da página. */}
      <footer className={s.rodape} />
      <RodapeLotus />
    </div>
  );
}
