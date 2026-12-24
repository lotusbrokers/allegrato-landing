'use client';

/**
 * Gran Ville Santo Angelo — porte de gran-ville-santo-angelo/index.html para React.
 * CSS em app/gran-ville-santo-angelo/gran-ville-santo-angelo.css, assets em
 * public/gran-ville-santo-angelo.
 *
 * As cenas de movimento ficam em components/cenas:
 *  - GranVilleAbertura: a flor da placa se abre e mostra a portaria;
 *  - GranVilleCaminho: as estradas até o bairro, na foto de satélite;
 *  - GranVilleBairro: a implantação, o paisagismo e o esporte, de cima para dentro;
 *  - GranVilleClube: a galeria do lazer;
 *  - GranVilleCasas: as seis casas-referência e o lote de cada uma.
 *
 * Os botões "Quero ver lotes perto de…" e "Quero uma casa assim" levam a escolha para
 * o formulário do fim, e dali para o CRM e para o WhatsApp.
 */

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { waHref } from '@/lib/dc-runtime';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { contarAoRolar, menosMovimento, revelarAoRolar } from '@/lib/movimento';
import FlorDoCerrado from './cenas/FlorDoCerrado';
import GranVilleAbertura from './cenas/GranVilleAbertura';
import GranVilleBairro from './cenas/GranVilleBairro';
import GranVilleCaminho from './cenas/GranVilleCaminho';
import GranVilleCasas from './cenas/GranVilleCasas';
import GranVilleClube from './cenas/GranVilleClube';
import Pedido, { WHATSAPP, type Empreendimento } from './cenas/Pedido';
import './cenas/fontes-de-espera.css';
import './cenas/surgir.css';

const IMG = '/gran-ville-santo-angelo';
const LOGO_CREME = `${IMG}/midia/a07e3e5cd3a25917.webp`;
const LOGO_COR = `${IMG}/midia/f169714c420776c5.webp`;

const GRAN_VILLE: Empreendimento = {
  nome: 'Gran Ville Santo Angelo',
  slug: 'gran-ville-santo-angelo',
  realizadora: 'GP Desenvolvimento Urbano',
  emailOpcional: true,
};

const waInteresse = waHref(WHATSAPP, 'Olá! Tenho interesse no Gran Ville Santo Angelo.');
const waDuvida = waHref(WHATSAPP, 'Olá! Tenho uma dúvida sobre o Gran Ville Santo Angelo.');

const MENU = [
  { href: '#essencia', nome: 'Essência' },
  { href: '#localizacao', nome: 'Localização' },
  { href: '#projeto', nome: 'O Projeto' },
  { href: '#clube', nome: 'Clube' },
  { href: '#casas', nome: 'Casas' },
  { href: '#gp', nome: 'A GP' },
];

const DISTANCIAS = [
  { cidade: 'Jundiaí', km: '24 km', tempo: '35 min' },
  { cidade: 'Campinas', km: '53 km', tempo: '56 min' },
  { cidade: 'São Paulo', km: '76 km', tempo: '1h33' },
];

const NUMEROS = [
  { numero: '450', unidade: ' mil m²', texto: 'Área total do empreendimento' },
  { numero: '200', unidade: ' mil m²', texto: 'Mata Atlântica preservada' },
  { numero: '395', texto: 'Lotes residenciais' },
  { numero: '22', texto: 'Lotes comerciais' },
];

/** `tracos` é o ícone, que se desenha quando o item aparece. */
const DIFERENCIAIS = [
  {
    nome: 'Área de lazer ampla',
    texto: 'Clube privativo completo e complexo esportivo integrados ao bairro.',
    tracos: ['M3 21V8l9-5 9 5v13', 'M3 21h18M9 21v-6h6v6'],
  },
  {
    nome: 'Loteamento com acesso controlado',
    texto: 'Totalmente murado, com duas portarias e monitoramento por CFTV.',
    tracos: ['M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z', 'M8 10V7a4 4 0 0 1 8 0v3'],
  },
  {
    nome: 'Primeiro bairro de Itupeva com gás Comgás',
    texto: 'Pioneiro na região a contar com gás canalizado.',
    tracos: ['M12 2v20M5 9l7-7 7 7', 'M12 11a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z'],
  },
  {
    nome: 'Soluções paisagísticas inovadoras',
    texto: 'Espécies nativas e revitalização do córrego em todo o empreendimento.',
    tracos: ['M12 22c4-3 7-7 7-12a7 7 0 0 0-14 0c0 5 3 9 7 12Z', 'M12 13c2 0 3-1 3-3M12 13c-2 0-3-1-3-3'],
  },
  {
    nome: 'Infraestrutura completa',
    texto: 'Inclusive rede de fibra óptica com internet de alta velocidade.',
    tracos: ['M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0', 'M12 18a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z'],
  },
  {
    nome: 'Lotes a partir de 360 m²',
    texto: 'Opções residenciais e comerciais para morar, trabalhar e desfrutar.',
    tracos: ['M3 21h18M6 21V11l6-4 6 4v10', 'M10 21v-5h4v5'],
  },
];

const NUMEROS_DA_GP = [
  { numero: '39', texto: 'Anos de história' },
  { numero: '19', depois: ' mil', texto: 'Unidades entregues' },
  { numero: '69', texto: 'Empreendimentos' },
];

const DUVIDAS = [
  {
    pergunta: 'Onde fica o Gran Ville Santo Angelo?',
    resposta:
      'Em Itupeva-SP, com acesso pela Rodovia Mario Tonolli. Jundiaí está a 24 km (35 min), Campinas a 53 km e São Paulo a 76 km.',
  },
  {
    pergunta: 'Quais são os tamanhos e tipos de lotes?',
    resposta:
      'São lotes residenciais e comerciais a partir de 360 m². No total, o empreendimento conta com 395 lotes residenciais e 22 lotes comerciais.',
  },
  {
    pergunta: 'O empreendimento é aprovado e regularizado?',
    resposta:
      'Sim. Loteamento com controle de acesso aprovado e registrado conforme a Lei 6766/79, aprovado pelo GRAPROHAB (certificado n°017/2023) e pela CETESB, com alvará de loteamento n°1.460/2023. Loteamento registrado no 1º Oficial de Registro de Imóveis de Jundiaí/SP.',
  },
  {
    pergunta: 'Quais são os itens de lazer?',
    resposta:
      'Clube privativo com piscinas, academia completa, spa, saunas seca e molhada, salão de festas, quiosques com churrasqueira e forno de pizza, playground, pet place, automercado e horta coletiva. Além de um complexo esportivo com 2 quadras poliesportivas, 2 quadras de areia (beach tennis/volley) e campo de futebol society.',
  },
  {
    pergunta: 'Como funciona a segurança?',
    resposta:
      'Condomínio totalmente murado, com duas portarias, sistema de controle de acesso automatizado e monitoramento por CFTV, além de rede de fibra óptica com internet de alta velocidade.',
  },
  {
    pergunta: 'Quem é a incorporadora?',
    resposta:
      'A GP Desenvolvimento Urbano, com mais de 39 anos de tradição em urbanização, mais de 19 mil unidades entregues e mais de 69 empreendimentos construídos. Presente em Itupeva desde 2012.',
  },
];

function rolarAte(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: menosMovimento() ? 'instant' : 'smooth' });
}

export default function GranVilleSantoAngelo({ outrosLancamentos }: { outrosLancamentos?: ReactNode } = {}) {
  const raiz = useRef<HTMLDivElement>(null);
  const cabecalho = useRef<HTMLElement>(null);
  const conversa = useRef<HTMLAnchorElement>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [pedido, setPedido] = useState<string>();

  useEffect(() => {
    if (!raiz.current) return;
    const aoRolar = () => {
      cabecalho.current?.classList.toggle('scrolled', window.scrollY > 60);
      conversa.current?.classList.toggle('show', window.scrollY > 700);
    };
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    const desligar = [revelarAoRolar(raiz.current), contarAoRolar(raiz.current)];
    return () => {
      window.removeEventListener('scroll', aoRolar);
      desligar.forEach((desliga) => desliga());
    };
  }, []);

  useEffect(() => {
    if (!menuAberto) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && setMenuAberto(false);
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [menuAberto]);

  /** Todos os links para uma parte da página passam por aqui. */
  const aoClicar = (e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    setMenuAberto(false);
    rolarAte(link.hash.slice(1));
  };

  const pedir = (oQue: string) => {
    setPedido(oQue);
    rolarAte('seu-pedido');
    // No celular o foco abriria o teclado por cima da rolagem.
    if (window.matchMedia('(pointer: fine)').matches) {
      document.getElementById('lead-nome')?.focus({ preventScroll: true });
    }
  };

  return (
    <div className="gv" ref={raiz} onClick={aoClicar}>
      {/* ====================== CABEÇALHO ====================== */}
      {/* O menu vai num atributo: trocar a classe apagaria o `scrolled`, que a rolagem põe. */}
      <header className="header" data-menu-aberto={menuAberto} ref={cabecalho}>
        <div className="wrap header__in">
          <a className="brand" href="#inicio" aria-label="Gran Ville Santo Angelo, início">
            <img
              className="brand__logo brand__logo--cream"
              {...imagemOtimizada(LOGO_CREME, [128, 256])}
              sizes="72px"
              alt="Gran Ville Santo Angelo"
              width={743}
              height={604}
            />
            <img
              className="brand__logo brand__logo--color"
              {...imagemOtimizada(LOGO_COR, [128, 256])}
              sizes="72px"
              alt=""
              width={743}
              height={604}
            />
          </a>
          <nav className="nav" aria-label="Navegação principal">
            {MENU.map(({ href, nome }) => (
              <a key={href} href={href}>
                {nome}
              </a>
            ))}
          </nav>
          <div className="header__cta">
            <a className="mini-wa" href={waInteresse} target="_blank" rel="noopener">
              <IconeWhatsApp />
              WhatsApp
            </a>
            <button
              type="button"
              className="burger"
              aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuAberto}
              aria-controls="menu-do-celular"
              onClick={() => setMenuAberto(!menuAberto)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </header>

      <div className="mobile-menu" id="menu-do-celular" data-aberto={menuAberto}>
        <img className="mobile-menu__logo" {...imagemOtimizada(LOGO_CREME, [128, 256])} sizes="80px" alt="" loading="lazy" />
        {MENU.map(({ href, nome }) => (
          <a key={href} href={href}>
            {nome}
          </a>
        ))}
        <a href="#faq">Dúvidas</a>
      </div>

      {/* ====================== ABERTURA ====================== */}
      <GranVilleAbertura>
        <div className="hero__content">
          <div className="wrap">
            <span className="hero__kicker">Gran Ville Santo Angelo, Itupeva · SP</span>
            <h1 className="hero__title">
              Acalente sua alma, <br />
              aconchegue sua <em>natureza</em>.
            </h1>
            <p className="hero__lede">
              O novo bairro planejado da GP, em uma região privilegiada, abraçando a essência da Mata Atlântica.
            </p>
            <div className="hero__cta">
              <a className="btn lg" href="#contato">
                Quero conhecer <Seta />
              </a>
              <a className="btn glass lg" href="#clube">
                Conhecer o clube
              </a>
            </div>
          </div>
        </div>
        <dl className="hero__bar">
          <div className="hfact">
            <dt>Área total</dt>
            <dd>
              450 <i>mil m²</i>
            </dd>
          </div>
          <div className="hfact">
            <dt>Lotes residenciais</dt>
            <dd>395</dd>
          </div>
          <div className="hfact">
            <dt>Mata Atlântica preservada</dt>
            <dd>
              200 <i>mil m²</i>
            </dd>
          </div>
          <div className="hfact">
            <dt>Lotes a partir de</dt>
            <dd>
              360 <i>m²</i>
            </dd>
          </div>
        </dl>
      </GranVilleAbertura>

      {/* ====================== ESSÊNCIA ====================== */}
      <section className="section manifesto" id="essencia">
        <div className="wrap manifesto__grid">
          <div data-surge="">
            <span className="eyebrow">A flor · O convite</span>
            <p className="manifesto__big">
              Uma flor inspirada no cerrado, um convite à sua família, aos seus afetos e à sua <em>vida</em>. Abraçando
              a essência da Mata Atlântica, prestamos homenagem à terra que chamaremos de lar.
            </p>
            <p className="muted">
              Contemplando as espécies nativas e o ecossistema para nos inspirar a viver bem, com tons terrosos e
              esverdeados que trazem os elementos da natureza viva para dentro do empreendimento.
            </p>
            <Etiquetas itens={['Mata Atlântica', 'Novo urbanismo', 'Paisagismo nativo', 'Sustentável']} />
          </div>
          <div className="convite-stack">
            <div className="manifesto__media" data-surge="">
              <img
                {...imagemOtimizada(`${IMG}/midia/184e1fd922cc11ad.webp`)}
                sizes="(max-width: 900px) 100vw, 640px"
                alt="Copa de uma árvore coberta de musgo, vista de baixo"
                loading="lazy"
              />
            </div>
            <div className="c2" data-surge="">
              <img
                {...imagemOtimizada(`${IMG}/midia/b43e53d49a3754eb.webp`, [384, 640])}
                sizes="(max-width: 900px) 46vw, 240px"
                alt="Bem-estar e contato com a natureza no Gran Ville Santo Angelo"
                loading="lazy"
              />
            </div>
            <svg className="flower-badge" viewBox="-130 -130 260 260" aria-hidden="true">
              <circle r="130" />
              <FlorDoCerrado />
            </svg>
          </div>
        </div>
      </section>

      {/* ====================== LOCALIZAÇÃO ====================== */}
      <section className="section loc" id="localizacao">
        <div className="wrap">
          <div className="loc__head" data-surge="">
            <div>
              <span className="eyebrow">Localização · Itupeva-SP</span>
              <h2 className="h2">
                O acolhimento do interior,
                <br />a <span className="realce">proximidade</span> da capital.
              </h2>
            </div>
            <p className="muted">
              Itupeva tornou-se o refúgio de quem deseja mais tranquilidade e, ao mesmo tempo, ter próximos os
              benefícios de uma metrópole. Vizinha a Jundiaí, uma das melhores cidades do Brasil para se viver, com
              escolas de alto padrão, shoppings e um dos maiores IDHs do país.
            </p>
          </div>
          <GranVilleCaminho />
          <dl className="dist-list">
            {DISTANCIAS.map(({ cidade, km, tempo }) => (
              <div key={cidade} data-surge="">
                <dt>{cidade}</dt>
                <dd>
                  <b>{km}</b> {tempo}
                </dd>
              </div>
            ))}
            <div data-surge="">
              <dt>Acesso</dt>
              <dd>Rod. Mario Tonolli</dd>
            </div>
          </dl>
          <div className="serra" data-surge="">
            <div>
              <span className="eyebrow">Vida Completa Serra Azul</span>
              <p>O maior complexo turístico da região, a poucos minutos.</p>
            </div>
            <Etiquetas
              itens={['Parque aquático Wet’n Wild', 'Parque temático Hopi Hari', 'Shopping Serra Azul', 'Outlet Premium']}
            />
          </div>
        </div>
      </section>

      {/* ====================== O PROJETO ====================== */}
      <section className="section stats" id="projeto">
        <div className="wrap">
          <div className="sec-head" data-surge="">
            <span className="eyebrow">O Projeto</span>
            <h2 className="h2">
              Um empreendimento que amplia tudo o que você sonhava sobre o <span className="realce">viver</span>.
            </h2>
            <p className="lead">
              Arquitetura contemporânea e as tendências do novo urbanismo são a base da concepção do Gran Ville Santo
              Angelo, integrando o empreendimento ao seu entorno e à natureza.
            </p>
          </div>
          <dl className="stats__grid">
            {NUMEROS.map(({ numero, unidade, texto }) => (
              <div className="stat" key={texto}>
                <dt>{texto}</dt>
                <dd>
                  <span data-conta="">{numero}</span>
                  {unidade && <small>{unidade}</small>}
                </dd>
              </div>
            ))}
          </dl>
          <div className="diffs">
            {DIFERENCIAIS.map(({ nome, texto, tracos }) => (
              <div className="diff" key={nome} data-surge="">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                  {tracos.map((traco) => (
                    <path key={traco} d={traco} pathLength={1} />
                  ))}
                </svg>
                <div>
                  <h3>{nome}</h3>
                  <p>{texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================== ARQUITETURA ====================== */}
      <section className="section arquitetura" id="arquitetura">
        <div className="wrap split">
          <div className="split__media" data-surge="">
            <img
              {...imagemOtimizada(`${IMG}/a008.jpg`)}
              sizes="(max-width: 920px) 160vw, 1130px"
              alt="Arquitetura com madeira, tijolos e pedras, integrada à natureza"
              loading="lazy"
            />
          </div>
          <div className="split__body" data-surge="">
            <span className="eyebrow">Arquitetura</span>
            <h2 className="h2">Naturalmente bela.</h2>
            <p className="lead">
              As estruturas seguem as cores e tonalidades da natureza, tons terrosos e esverdeados, em busca do
              equilíbrio entre as construções e o seu redor.
            </p>
            <p className="muted">
              A arquitetura valoriza a luz natural e as aberturas para a amplitude dos ambientes. Madeira, tijolos e
              pedras compõem uma expressão estética mais fluida e humana.
            </p>
            <Etiquetas itens={['Madeira', 'Tijolos', 'Pedras', 'Luz natural']} />
          </div>
        </div>
      </section>

      {/* ============ IMPLANTAÇÃO, PAISAGISMO E ESPORTE ============ */}
      <GranVilleBairro aoPedir={pedir} />

      {/* ====================== CLUBE ====================== */}
      <section className="section club" id="clube">
        <div className="wrap">
          <span className="eyebrow">Clube privativo</span>
          <h2 className="h2">
            Piscinas, fitness, saunas e saúde a serviço do seu <span className="realce">bem-estar</span>.
          </h2>
          <GranVilleClube />
        </div>
      </section>

      {/* ====================== CASAS ====================== */}
      <section className="section casas" id="casas">
        <div className="wrap">
          <div className="casas__head">
            <div>
              <span className="eyebrow">Projetos de casas</span>
              <h2 className="h2">
                Seis projetos assinados, prontos para inspirar o seu <span className="realce">lar</span>.
              </h2>
            </div>
            <p className="muted">
              Referências de arquitetura desenvolvidas por escritórios convidados para os lotes do Gran Ville Santo
              Angelo. Quatro delas trazem a planta humanizada, um estudo de implantação da casa no lote: clique nela
              para ampliar.
            </p>
          </div>
          <GranVilleCasas aoPedir={pedir} />
        </div>
      </section>

      {/* ====================== A GP ====================== */}
      <section className="section gp" id="gp">
        <div className="wrap gp__grid">
          <figure className="gp__media" data-surge="">
            <img
              {...imagemOtimizada(`${IMG}/midia/d627779b29ab7ade.webp`)}
              sizes="(max-width: 920px) 100vw, 560px"
              alt="Foto real de empreendimento entregue pela GP Desenvolvimento Urbano"
              loading="lazy"
            />
            <figcaption>Foto real · Gran Ville São Venâncio</figcaption>
          </figure>
          <div data-surge="">
            <span className="eyebrow">Realização GP Desenvolvimento Urbano</span>
            <h2 className="h2">Tradição em urbanização nacional.</h2>
            <p className="muted">
              Com mais de 39 anos, a GP Desenvolvimento Urbano desempenha um papel fundamental no desenvolvimento urbano
              inteligente, sustentável e alinhado às tendências globais. A GP é referência em projetos planejados na
              região metropolitana de São Paulo e chegou a Itupeva há mais de 10 anos, em 2012, com o Gran Ville São
              Venâncio.
            </p>
            <dl className="gp__stats">
              {NUMEROS_DA_GP.map(({ numero, depois, texto }) => (
                <div key={texto}>
                  <dt>{texto}</dt>
                  <dd>
                    +<span data-conta="">{numero}</span>
                    {depois}
                  </dd>
                </div>
              ))}
            </dl>
            <Etiquetas
              itens={['Transparência nas negociações', 'Desenvolvimento para a região', '+20 milhões de m² urbanizados']}
            />
          </div>
        </div>
      </section>

      {/* ====================== DÚVIDAS ====================== */}
      <section className="section faq" id="faq">
        <div className="wrap faq__grid">
          <div>
            <span className="eyebrow">Dúvidas frequentes</span>
            <h2 className="h2">Tudo o que você precisa saber.</h2>
            <p className="muted">Não encontrou sua resposta? Fale com um corretor da Lotus pelo WhatsApp.</p>
            <a className="btn wa" href={waDuvida} target="_blank" rel="noopener">
              Tirar dúvida no WhatsApp
            </a>
          </div>
          <div className="acc">
            {DUVIDAS.map(({ pergunta, resposta }) => (
              <details key={pergunta} name="duvidas">
                <summary>{pergunta}</summary>
                <p>{resposta}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ====================== CONTATO ====================== */}
      <section className="section contact" id="contato">
        <img
          className="contact__bg"
          {...imagemOtimizada(`${IMG}/midia/184e1fd922cc11ad.webp`)}
          sizes="100vw"
          alt=""
          loading="lazy"
        />
        <div className="wrap contact__grid">
          <div>
            <span className="eyebrow">Fale com a Lotus</span>
            <h2 className="h2">
              Venha viver o
              <br />
              Gran Ville Santo Angelo.
            </h2>
            <p className="lead">
              Agende sua visita com a Lotus e conheça de perto o novo bairro planejado de Itupeva. Consulte condições.
            </p>
            <div className="chan">
              <span className="chan__ic">
                <IconeWhatsApp />
              </span>
              <div>
                <div className="chan__l">WhatsApp · Lotus Brokers</div>
                <a className="chan__v" href={waInteresse} target="_blank" rel="noopener">
                  (11) 92614-3393
                </a>
              </div>
            </div>
            <div className="chan">
              <span className="chan__ic">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
                  <path d="M3 21V9l9-6 9 6v12M3 21h18M9 21v-6h6v6"></path>
                </svg>
              </span>
              <div>
                <div className="chan__l">Realização de vendas</div>
                <div className="chan__v">Lotus Brokers</div>
              </div>
            </div>
          </div>
          <div className="contact__form" id="seu-pedido">
            <h3>Receba mais informações</h3>
            <p>Preencha e fale agora com um consultor pelo WhatsApp.</p>
            {pedido && (
              <p className="contact__pedido">
                <span>
                  Seu pedido: <strong>{pedido}</strong>
                </span>
                <button type="button" onClick={() => setPedido(undefined)}>
                  Trocar
                </button>
              </p>
            )}
            <Pedido id="lead" empreendimento={GRAN_VILLE} botao="Quero saber mais" pedido={pedido} />
            <p className="contact__sigilo">Seus dados não são compartilhados com terceiros.</p>
          </div>
        </div>
      </section>

      {/* Outros lançamentos: vem pronto da page.tsx (components/OutrosLancamentos). */}
      {outrosLancamentos}

      {/* ====================== RODAPÉ ====================== */}
      <footer className="footer">
        <div className="wrap">
          <div className="footer__top">
            <div>
              <a href="#inicio" aria-label="Gran Ville Santo Angelo, voltar ao início">
                <img
                  className="footer__logo"
                  {...imagemOtimizada(LOGO_CREME, [128, 256])}
                  sizes="104px"
                  alt="Gran Ville Santo Angelo"
                  width={743}
                  height={604}
                  loading="lazy"
                />
              </a>
              <p>O novo bairro planejado de Itupeva. Um empreendimento GP Desenvolvimento Urbano.</p>
            </div>
            <div className="footer__col">
              <h5>Navegação</h5>
              {MENU.map(({ href, nome }) => (
                <a key={href} href={href}>
                  {nome}
                </a>
              ))}
            </div>
            <div className="footer__col">
              <h5>Contato</h5>
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">
                WhatsApp (11) 92614-3393
              </a>
              <a href="#contato">Fale com a Lotus</a>
              <a href="#contato">Agende sua visita</a>
            </div>
          </div>
          <p className="footer__legal">
            Gran Ville Santo Ângelo, loteamento com controle de acesso aprovado e registrado conforme Lei 6766/79,
            aprovado pelo GRAPROHAB conforme certificado de aprovação n°017/2023, protocolo GRAPROHAB n°18.073, aprovado
            pela CETESB conforme TCRA n°13.202/2023, processo CETESB/SIMA n°3600376/2022, alvará de loteamento
            n°1.460/2023, Decreto de aprovação n°3.630 de 29/06/2023, todos emitidos pela Prefeitura Municipal de
            Itupeva. Loteamento registrado no 1º Oficial de Registro de Imóveis de Jundiaí/SP. Imagens e perspectivas
            meramente ilustrativas. As metragens e itens de lazer referem-se ao projeto aprovado e podem sofrer
            alterações. Consulte condições comerciais.
          </p>
          <div className="footer__bot">
            <span>© 2026 Gran Ville Santo Angelo · GP Desenvolvimento Urbano</span>
            <span>
              Realização de vendas · <b>Lotus Brokers</b>
            </span>
          </div>
        </div>
      </footer>

      <a className="fab" ref={conversa} href={waInteresse} target="_blank" rel="noopener" aria-label="Falar no WhatsApp">
        <IconeWhatsApp />
        <span>Falar no WhatsApp</span>
      </a>
    </div>
  );
}

function Etiquetas({ itens }: { itens: string[] }) {
  return (
    <ul className="tag-row">
      {itens.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Seta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6"></path>
    </svg>
  );
}

function IconeWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.3c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.3 8.3 0 1 1 12 20.3Zm5.5-5.9c-.3-.2-1.7-.8-2-.9-.3-.1-.5-.2-.6.1-.2.3-.7.9-.8 1-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.6-1.5-.9-2-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3 0 1.4 1 2.7 1.1 2.9.2.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3Z"></path>
    </svg>
  );
}
