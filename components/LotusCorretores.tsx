'use client';
import { footerLegalLine } from '@/lib/site';
import { SQUADS, nomesDosSquads } from '@/lib/squads';
import { conteudoRealDe, fotoDoCorretor } from '@/lib/corretores-conteudo';
import { especialidadesDoSite, especialistaEm } from '@/lib/especialidades';
import { estaNoSite, hrefDoCorretor, slugsDosCorretores } from '@/lib/corretores-perfil';
import type { ImovelBusca } from '@/lib/imoveis';
import NotaNoGoogle from './NotaNoGoogle';

/**
 * LotusCorretores — porte 1:1 de lotus-corretores/index.html (mecanismo dc-runtime) para React.
 * Visual e comportamento idênticos ao estático. Dados hard-coded (viram fetch numa fase futura).
 *
 * Convenções de porte:
 *  - style="css literal"  -> style={parseStyle('css literal')}
 *  - style-hover="css"    -> <Hoverable baseStyle={...} hoverStyle={parseStyle('css')}>
 *  - sc-for / sc-if       -> .map() / {cond && ...}
 *  - image-slot           -> <ImageSlot> (gradiente de fundo; sem src => só gradiente)
 *  - carrossel (setInterval 5s), filtros, toggle perfil, form, FAQ -> useState/useEffect
 */

import Link from 'next/link';
import LotusHeader from './LotusHeader';
import React, {
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { codigoDestaAba } from '@/lib/corretor-do-link';
import { leadDoPortal, sendLead } from '@/lib/lead';

import { logoLotus } from '@/lib/imagem-otimizada';
/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/**
 * Converte uma string CSS ("a:b;c:d") em objeto React.CSSProperties.
 * camelCase nas propriedades; preserva valores EXATOS (cores, px, gradientes).
 * Split cuidadoso: separa apenas no PRIMEIRO ":" de cada declaração (valores
 * como gradientes e data: URIs contêm ":" internos). -webkit- -> Webkit; --custom mantém.
 */
function parseStyle(css: string): CSSProperties {
  const out: Record<string, string> = {};
  if (!css) return out;
  for (const decl of css.split(';')) {
    const trimmed = decl.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(':');
    if (idx === -1) continue;
    const rawProp = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (!rawProp) continue;
    const prop = rawProp.startsWith('--')
      ? rawProp // custom property: mantém como está
      : rawProp.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
    out[prop] = value;
  }
  return out as CSSProperties;
}

/**
 * Reproduz style-hover do dc-runtime: hoverStyle vira :hover.
 * Aplica hoverStyle (merge sobre baseStyle) no mouseenter e remove no mouseleave.
 */
type HoverableProps<T extends keyof React.JSX.IntrinsicElements> = {
  as?: T;
  baseStyle: CSSProperties;
  hoverStyle: CSSProperties;
  children?: ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, 'style' | 'children'>;

function Hoverable<T extends keyof React.JSX.IntrinsicElements = 'div'>({
  as,
  baseStyle,
  hoverStyle,
  children,
  ...rest
}: HoverableProps<T>) {
  const [hover, setHover] = useState(false);
  // Rota interna (href "/..." não-âncora) vira <Link> do Next: navegação
  // client-side instantânea + prefetch, sem full reload/tela branca.
  const rprops = rest as Record<string, unknown>;
  const href = typeof rprops.href === 'string' ? rprops.href : undefined;
  const isInternal =
    as === 'a' && href?.startsWith('/') && rprops.target !== '_blank';
  const Tag: React.ElementType = isInternal ? Link : (as || 'div');
  const { target: _t, ...linkRest } = rprops;
  const tagProps = isInternal ? linkRest : rest;
  return (
    <Tag
      {...tagProps}
      style={hover ? { ...baseStyle, ...hoverStyle } : baseStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children}
    </Tag>
  );
}

/**
 * image-slot do dc-runtime: bloco com gradiente de fundo (fallback) e, quando há
 * src, a imagem cobrindo (object-fit:cover). Sem src => só o gradiente.
 * Gradiente idêntico ao do estático: linear-gradient(135deg,#1d3a2c,#3f6249).
 */
/** Iniciais (até 2) a partir do nome — fallback de avatar quando não há foto. */
function initialsOf(name?: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '';
  return (first + last).toUpperCase();
}

function ImageSlot({
  src,
  id,
  style,
  alt = '',
  prioridade = false,
  initials,
}: {
  src?: string;
  id?: string;
  style?: CSSProperties;
  alt?: string;
  /**
   * Imagem acima da dobra (hero, capa, primeira foto da galeria).
   *
   * Sai do lazy e pede prioridade alta: adiar o que já está na tela
   * atrasaria o LCP em vez de aliviar a página. Só para o que o usuário vê
   * sem rolar — marcar demais anula o ganho.
   */
  prioridade?: boolean;
  /** Nome para gerar iniciais quando não há `src` (avatar-fallback). */
  initials?: string;
}) {
  // Uma foto que responde 404 (photo_url apontando para arquivo removido, ou
  // override local antes do arquivo subir) deixava um <img> quebrado no lugar
  // do avatar. Marcar o erro faz cair no mesmo fallback de iniciais do caso
  // "sem src".
  //
  // Guardamos QUAL src falhou, não um booleano: o painel de perfil reaproveita
  // a mesma instância de ImageSlot ao trocar de corretor, e um booleano ficaria
  // preso em `true`, escondendo a foto boa do corretor seguinte.
  const [srcComErro, setSrcComErro] = useState<string | null>(null);
  const falhou = !!src && srcComErro === src;
  const fallbackInitials = !src || falhou ? initialsOf(initials) : '';
  return (
    <div
      id={id}
      style={{
        display: 'block',
        background: 'linear-gradient(135deg,#1d3a2c,#3f6249)',
        ...style,
      }}
    >
      {src && !falhou ? (
        <img
          src={src}
          alt={alt}
          loading={prioridade ? 'eager' : 'lazy'}
          fetchPriority={prioridade ? 'high' : undefined}
          decoding="async"
          onError={() => setSrcComErro(src)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            // As fotos são 4:5 (medida do painel de perfil), mas o card da
            // listagem é QUADRADO. Com o padrão `center`, o cover comia 12,5%
            // do topo e decepava a cabeça de quem tem enquadramento fechado.
            // Ancorar no topo joga todo o recorte para a base — que é peito,
            // não rosto — e alinha as cabeças na mesma altura entre os cards.
            objectPosition: 'center top',
          }}
        />
      ) : (
        fallbackInitials && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(247,242,232,.9)',
              fontFamily: "'Fraunces',serif",
              fontWeight: 400,
              fontSize: 'clamp(15px, 42%, 40px)',
              letterSpacing: '.02em',
            }}
          >
            {fallbackInitials}
          </span>
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dados estáticos (valores exatos do fonte)                          */
/* ------------------------------------------------------------------ */

const WHATSAPP_DEFAULT = '5511926143393';

type Broker = {
  id: string;
  name: string;
  first: string;
  squad: string;
  area: string;
  city: string;
  /** null = CRECI não informado no dashboard. */
  creci: string | null;
  active: number;
  founder?: boolean;
  slot: string;
  /** Foto real (portal_brokers.photo_url). Sem foto => avatar de iniciais. */
  photoUrl?: string | null;
  /** portal_brokers.especialidades, como gravadas na Dash. null = nenhuma: vale `area`. */
  especialidades: string[] | null;
};

// VAZIO DE PROPÓSITO — não repovoar.
//
// Aqui moravam oito corretores de demonstração, herdados do porte do site
// estático: "Erick Santos", "Marina Tavares" e companhia, com CRECI
// 000000-F em diante. Eles só entravam quando a lista do banco chegava
// vazia, o que parecia nunca acontecer — até 23/09/2026, quando a leitura
// passou a responder "permission denied for view user_profiles" e o site
// publicou oito pessoas inventadas, cada uma com um CRECI falso.
//
// Num site de imobiliária, dado de fachada no ar é pior do que página
// vazia: o CRECI é registro profissional, e o visitante não tem como saber
// que aquilo é enfeite. Sem corretor, a página diz que a lista está sendo
// atualizada e oferece o WhatsApp (ver o bloco `equipeVazia`).
const BROKERS_FALLBACK: Broker[] = [];

// Campos que ainda não existem em tenant_brokers ficam com placeholder até
// virem do banco (squad/area/creci/rating/reviews/active). Ver decisão de
// escopo: nome+foto reais, resto placeholder.
// CRECI real (só o número no banco) -> "CRECI <n>". Sem valor => placeholder.
// `null` quando não há número: a linha some do card em vez de exibir um
// travessão solto. Volta sozinha quando o CRECI for preenchido no dashboard.
function formatCreci(creci: string | null): string | null {
  const c = (creci ?? '').trim();
  if (!c) return null;
  return /creci/i.test(c) ? c : 'CRECI ' + c;
}

// Só entra na listagem quem tem CRECI cadastrado no dashboard e foto
// (estaNoSite, em lib/corretores-perfil: a mesma regra decide quem tem página
// própria e quem vai para o sitemap). O CRECI é exigido desde 07/08/2026,
// quando os nove corretores passaram a ter número; a foto, desde 31/12/2026.
// Um corretor novo sem um dos dois fica fora do site até o cadastro ser
// completado.

// A view portal_brokers não expõe squad nem cidade: `realToBroker` preenche
// todos com "Especialista" e "Jundiaí". O efeito era filtro que não filtra —
// as quatro opções de squad e as cidades Itupeva/Vinhedo não achavam ninguém —
// e uma tarja dourada idêntica em todo card e perfil. Enquanto os campos não
// existirem no dashboard, os controles ficam fora. Virando as flags, voltam.
const SQUAD_NO_DASH = false;
const CIDADE_NO_DASH = false;

// "1 imóvel ativo" / "N imóveis ativos". Zero não vira texto: "0 imóveis
// ativos" só chama atenção para um cadastro incompleto.
function imoveisAtivosLabel(n: number): string | null {
  if (n <= 0) return null;
  return n === 1 ? '1 imóvel ativo' : `${n} imóveis ativos`;
}

// Junta só o que existe, para não sobrar " · " pendurado.
function linhaCredenciais(...partes: (string | null)[]): string {
  return partes.filter(Boolean).join(' · ');
}

function realToBroker(b: {
  id: string;
  name: string;
  photoUrl: string | null;
  creci: string | null;
  imoveisAtivos: number;
  especialidades: string[] | null;
}): Broker {
  return {
    id: b.id,
    name: b.name,
    first: b.name.trim().split(/\s+/)[0] || b.name,
    squad: 'Especialista',
    area: 'Jundiaí e Itupeva',
    city: 'Jundiaí',
    creci: formatCreci(b.creci),
    active: b.imoveisAtivos,
    slot: 'c-' + b.id,
    // O banco tem prioridade: a foto local só entra quando photo_url está
    // vazio. Assim, publicar a foto no dashboard desativa a local sozinho.
    photoUrl: fotoDoCorretor(b),
    especialidades: b.especialidades,
  };
}

// Aqui morava bioFor: uma bio genérica em primeira pessoa ("Comecei no mercado
// imobiliário porque gosto de gente...") posta na boca de quem ainda não tinha
// bio própria em CONTEUDO_REAL. Saiu em 16/11/2026, quando o perfil virou página
// indexável: texto inventado assinado por uma pessoa real. Sem bio, o perfil
// mostra só o que o cadastro tem.

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

export default function LotusCorretores({
  whatsapp = WHATSAPP_DEFAULT,
  brokers,
  perfilId,
  imoveisDoPerfil = [],
}: {
  whatsapp?: string;
  /** Corretores reais (portal_brokers). Vazio/undefined => fallback demo. */
  brokers?: { id: string; name: string; photoUrl: string | null; creci: string | null; imoveisAtivos: number; especialidades: string[] | null }[];
  /**
   * Página de um corretor (/lotus-corretores/<slug>): o id dele. Sem isto, a
   * tela é a listagem. Até 16/11/2026 o perfil abria aqui dentro por estado,
   * sem endereço próprio; ver lib/corretores-perfil.
   */
  perfilId?: string;
  /** Perfil: os imóveis publicados que o corretor captou, já resolvidos pela rota. */
  imoveisDoPerfil?: ImovelBusca[];
} = {}) {
  // Fonte dos corretores: banco (se veio algum) ou fallback demo.
  const doBanco: Broker[] =
    brokers && brokers.length > 0 ? brokers.map(realToBroker) : BROKERS_FALLBACK;
  const BROKERS: Broker[] = doBanco.filter(estaNoSite);
  // O endereço de cada perfil, pela mesma regra da rota e do sitemap.
  const slugPorId = slugsDosCorretores(BROKERS);

  // state (espelha o `state` do dc-runtime)
  const [fSquad, setFSquad] = useState('any');
  const [fCity, setFCity] = useState('any');
  const [fName, setFName] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const [formDone, setFormDone] = useState(false);
  const [form, setForm] = useState({ nome: '', whats: '', assunto: 'Quero comprar' });

  const rootRef = useRef<HTMLDivElement>(null);

  // waLink — lógica exata do script.
  const wa =
    'https://wa.me/' +
    String(whatsapp ?? WHATSAPP_DEFAULT) +
    '?text=' +
    encodeURIComponent('Quero falar com um corretor especialista da Lotus.');
  const waLink = wa;

  // Filtro de brokers (lógica exata do script).
  const list = BROKERS.filter(
    (b) =>
      (fSquad === 'any' || b.squad === fSquad) &&
      (fCity === 'any' || b.city === fCity) &&
      (fName.trim() === '' || b.name.toLowerCase().includes(fName.toLowerCase()))
  );

  // O corretor da página (/lotus-corretores/<slug>). A rota só chega aqui com um
  // id que está na lista; sem ele, não há perfil para montar.
  const raw = (perfilId && BROKERS.find((b) => b.id === perfilId)) || null;
  // "Alexandra  Niero": o cadastro tem espaço duplo em vários nomes.
  const nomeLimpo = raw ? raw.name.trim().replace(/\s+/g, ' ') : '';
  const sel = raw && {
    ...raw,
    // WhatsApp da Lotus com o nome de quem a pessoa escolheu.
    wa: 'https://wa.me/' + String(whatsapp ?? WHATSAPP_DEFAULT) + '?text=' + encodeURIComponent(`Olá! Quero falar com ${nomeLimpo}, da Lotus.`),
    // Só bio real (CONTEUDO_REAL). Sem ela, a seção "Sobre" não aparece.
    bio: conteudoRealDe(raw.name)?.bio ?? [],
    // `area` já traz a cidade e `squad` é fixo em "Especialista" — repetir os
    // dois viraria chip duplicado. Depois da cidade, as especialidades reais
    // (até 5); sem nenhuma, só a cidade. "Casas", "Apartamentos" e "Avaliação
    // gratuita" eram iguais para todos e saíram em 27/10.
    chips: [raw.area, ...especialidadesDoSite(raw.especialidades)],
  };

  // A pergunta "Quem é o melhor corretor para X?" saiu junto com sua resposta:
  // afirmava nota e "dezenas de famílias atendidas", números que não existem em
  // lugar nenhum. Sobra o que é verificável.
  const pf = !raw ? [] : [
    { q: 'Como falar com ' + raw.first + '?', a: 'Pelo botão de WhatsApp direto nesta página, pelo formulário de contato, ou agendando uma conversa. ' + raw.first + ' responde pessoalmente.' },
  ];
  const profileFaqs = pf.map((f, i) => ({
    q: f.q,
    a: f.a,
    open: openFaq === i,
    sign: openFaq === i ? '–' : '+',
    toggle: () => setOpenFaq((cur) => (cur === i ? -1 : i)),
  }));

  const submitForm = (e: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    // O formulário só aparece no perfil, então `sel` existe aqui; o guard é para o tipo.
    if (!sel) return;
    // "Alexandra  Niero": o cadastro tem espaço duplo em vários nomes.
    const escolhido = sel.name.trim().replace(/\s+/g, ' ');
    sendLead(
      leadDoPortal(
        'corretores',
        {
          name: form.nome,
          phone: form.whats,
          interest: `Contato com ${escolhido}`,
          detalhes: [`Corretor escolhido: ${escolhido}`, form.assunto],
        },
        codigoDestaAba(),
      ),
    );
    setFormDone(true);
  };

  const count = list.length;
  const hasBrokers = list.length > 0;
  const noBrokers = list.length === 0;
  // Lista vazia por falta de gente, e nao por causa do filtro.
  const equipeVazia = BROKERS.length === 0;
  // Listagem em /lotus-corretores; perfil em /lotus-corretores/<slug>.
  const isDirectory = !perfilId;
  const isProfile = Boolean(sel);
  const notDone = !formDone;

  return (
    <div ref={rootRef}>
      {/* HEADER */}
      <LotusHeader active="corretores" maxWidth={1200} whatsapp={whatsapp} />

      {/* ============ DIRETÓRIO ============ */}
      {isDirectory && (
        <div>
          {/* hero */}
          <section style={parseStyle('background:#1d3a2c;position:relative;overflow:hidden;')}>
            <div style={parseStyle('position:absolute;inset:0;opacity:.05;mix-blend-mode:overlay;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'140\' height=\'140\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E");')}></div>
            <div style={parseStyle('position:relative;max-width:1000px;margin:0 auto;padding:96px 32px;text-align:center;')}>
              {/* "Corretores de imóveis em Jundiaí e Itupeva" no H1 desde
                  13/11/2026 (auditoria do site, "Um H1 só, com a palavra-chave").
                  Ocupa a linha pequena de cima, que dizia "Nossa equipe", com o
                  mesmo desenho, no padrão do H1 da home. */}
              <h1 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(36px,5vw,62px);line-height:1.04;letter-spacing:-.02em;color:#f7f2e8;margin:0 0 22px;")}><span style={parseStyle("display:block;font-family:'Hanken Grotesk',system-ui,sans-serif;font-size:13px;font-weight:600;line-height:normal;letter-spacing:.22em;text-transform:uppercase;color:#cdab6e;margin-bottom:24px;")}>Corretores de imóveis em Jundiaí e Itupeva</span>{' '}Especialistas que conhecem o seu bairro <em style={parseStyle('font-style:italic;color:#cdab6e;')}>pelo nome.</em></h1>
              <p style={parseStyle('font-size:clamp(16px,1.7vw,20px);color:rgba(247,242,232,.82);font-weight:300;line-height:1.55;max-width:600px;margin:0 auto;')}>Na Lotus você não fala com um generalista de tudo. Encontre o corretor certo por bairro, especialidade ou squad.</p>
              {/* Nota da Lotus no Google (auditoria do site de 13/11/2026:
                  "Avaliações do Google" não apareciam nesta página). */}
              <div style={parseStyle('margin-top:28px;')}><NotaNoGoogle /></div>
              <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;max-width:920px;margin:48px auto 0;text-align:left;')}>
                <div style={parseStyle('background:rgba(247,242,232,.06);border:1px solid rgba(247,242,232,.12);border-radius:16px;padding:24px;')}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdab6e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={parseStyle('margin-bottom:14px;')}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                  <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:18px;color:#f7f2e8;margin:0 0 8px;")}>Especialistas por bairro e condomínio</h3>
                  <p style={parseStyle('font-size:14px;color:rgba(247,242,232,.72);font-weight:300;line-height:1.55;margin:0;')}>Cada corretor domina o seu território, conhece as ruas, os condomínios e o preço justo daquele metro quadrado.</p>
                </div>
                <div style={parseStyle('background:rgba(247,242,232,.06);border:1px solid rgba(247,242,232,.12);border-radius:16px;padding:24px;')}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdab6e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={parseStyle('margin-bottom:14px;')}><path d="M22 10 12 5 2 10l10 5 10-5Z"></path><path d="M6 12v5c0 1 2.7 3 6 3s6-2 6-3v-5"></path></svg>
                  <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:18px;color:#f7f2e8;margin:0 0 8px;")}>Treinamento semanal</h3>
                  <p style={parseStyle('font-size:14px;color:rgba(247,242,232,.72);font-weight:300;line-height:1.55;margin:0;')}>Todo time passa por capacitação toda semana, mercado, negociação e atendimento sempre afiados.</p>
                </div>
                <div style={parseStyle('background:rgba(247,242,232,.06);border:1px solid rgba(247,242,232,.12);border-radius:16px;padding:24px;')}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdab6e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={parseStyle('margin-bottom:14px;')}><path d="m12 2 2.4 7.4H22l-6 4.4 2.3 7.2-6.3-4.6-6.3 4.6L8 13.8 2 9.4h7.6L12 2Z"></path></svg>
                  <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:18px;color:#f7f2e8;margin:0 0 8px;")}>Foco em serviço de excelência</h3>
                  <p style={parseStyle('font-size:14px;color:rgba(247,242,232,.72);font-weight:300;line-height:1.55;margin:0;')}>Atendimento humano e presente, do primeiro café ao pós-chave. A relação não termina na assinatura.</p>
                </div>
                <div style={parseStyle('background:rgba(247,242,232,.06);border:1px solid rgba(247,242,232,.12);border-radius:16px;padding:24px;')}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdab6e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={parseStyle('margin-bottom:14px;')}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.9"></path><path d="M16 3.1a4 4 0 0 1 0 7.8"></path></svg>
                  <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:18px;color:#f7f2e8;margin:0 0 8px;")}>Time em squads, não um faz-tudo</h3>
                  <p style={parseStyle('font-size:14px;color:rgba(247,242,232,.72);font-weight:300;line-height:1.55;margin:0;')}>{nomesDosSquads()}: você sempre cai com quem é especialista no seu caso.</p>
                </div>
                <div style={parseStyle('background:rgba(247,242,232,.06);border:1px solid rgba(247,242,232,.12);border-radius:16px;padding:24px;')}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdab6e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={parseStyle('margin-bottom:14px;')}><path d="M3 3v18h18"></path><path d="m7 14 3-4 3 3 5-7"></path></svg>
                  <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:18px;color:#f7f2e8;margin:0 0 8px;")}>Metodologia que vende até 10x mais rápido</h3>
                  <p style={parseStyle('font-size:14px;color:rgba(247,242,232,.72);font-weight:300;line-height:1.55;margin:0;')}>Trabalhamos com um modelo de negócios consagrado mundo afora, com processo e dado, que acelera a venda em até 10x frente ao jeito tradicional.</p>
                </div>
                <div style={parseStyle('background:rgba(247,242,232,.06);border:1px solid rgba(247,242,232,.12);border-radius:16px;padding:24px;')}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdab6e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={parseStyle('margin-bottom:14px;')}><path d="m22 8-6 4 6 4V8Z"></path><rect x="2" y="6" width="14" height="12" rx="2"></rect></svg>
                  <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:18px;color:#f7f2e8;margin:0 0 8px;")}>Marketing, vídeo e foto profissionais</h3>
                  <p style={parseStyle('font-size:14px;color:rgba(247,242,232,.72);font-weight:300;line-height:1.55;margin:0;')}>Equipe própria de marketing, gravação de vídeos e fotógrafos profissionais, que coloca cada corretor muito acima da média do mercado.</p>
                </div>
              </div>
            </div>
          </section>

          {/* filtros */}
          <section style={parseStyle('max-width:1200px;margin:0 auto;padding:36px 32px 0;')}>
            <div style={parseStyle('display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;')}>
              <div style={parseStyle('display:flex;flex-wrap:wrap;gap:10px;align-items:center;')}>
                {SQUAD_NO_DASH && (
                  <select className="lt-field" value={fSquad} onChange={(e) => setFSquad(e.target.value)}>
                    <option value="any">Todos os squads</option>
                    {SQUADS.map((s) => (<option key={s.nome} value={s.nome}>{s.nome}</option>))}
                  </select>
                )}
                {CIDADE_NO_DASH && (
                  <select className="lt-field" value={fCity} onChange={(e) => setFCity(e.target.value)}>
                    <option value="any">Todas as cidades</option><option value="Jundiaí">Jundiaí</option><option value="Itupeva">Itupeva</option><option value="Vinhedo">Vinhedo</option>
                  </select>
                )}
              </div>
              <div style={parseStyle('position:relative;')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8aa593" strokeWidth="2" style={parseStyle('position:absolute;left:14px;top:50%;transform:translateY(-50%);')}><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2"></path></svg>
                <input className="lt-field" type="text" placeholder="Buscar por nome" value={fName} onInput={(e) => setFName((e.target as HTMLInputElement).value)} style={parseStyle('padding-left:38px;width:220px;')} />
              </div>
            </div>
            <div style={parseStyle('font-size:13.5px;color:#8aa593;margin-top:18px;')}>{count} corretores especialistas na sua região</div>
          </section>

          {/* grid */}
          <section style={parseStyle('max-width:1200px;margin:0 auto;padding:24px 32px 90px;')}>
            {hasBrokers && (
              <>
                <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:24px;')}>
                  {list.map((b, i) => (
                    <Hoverable key={i} baseStyle={parseStyle('position:relative;display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 16px 40px -32px rgba(21,36,28,.32);transition:transform .3s ease, box-shadow .3s ease;')} hoverStyle={parseStyle('transform:translateY(-4px);box-shadow:0 28px 56px -34px rgba(21,36,28,.46)')}>
                      <div style={parseStyle('position:relative;aspect-ratio:1/1;background:#1d3a2c;')}>
                        <ImageSlot id={b.slot} src={b.photoUrl || undefined} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={b.name} initials={b.name} />
                        {b.founder && (<span style={parseStyle('position:absolute;top:12px;left:12px;background:#b18a4a;color:#15241c;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:5px 11px;border-radius:30px;')}>Fundador</span>)}
                      </div>
                      <div style={parseStyle('padding:18px;display:flex;flex-direction:column;flex:1;')}>
                        {SQUAD_NO_DASH && (
                          <div style={parseStyle('font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#b18a4a;margin-bottom:7px;')}>{b.squad}</div>
                        )}
                        <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:20px;color:#15241c;margin:0 0 4px;line-height:1.05;")}>{b.name}</h3>
                        <div style={parseStyle('font-size:13px;color:#3f6249;')}>Especialista em {especialistaEm(b.especialidades, b.area)}</div>
                        {linhaCredenciais(b.creci, imoveisAtivosLabel(b.active)) && (
                          <div style={parseStyle('font-size:12px;color:#8aa593;margin-top:4px;')}>{linhaCredenciais(b.creci, imoveisAtivosLabel(b.active))}</div>
                        )}
                        <div style={parseStyle('display:flex;gap:8px;margin-top:16px;')}>
                          <Hoverable as="a" href={hrefDoCorretor(slugPorId[b.id])} baseStyle={parseStyle('flex:1;display:block;text-align:center;text-decoration:none;background:#1d3a2c;color:#f7f2e8;font-weight:600;font-size:13px;padding:10px;border:none;border-radius:9px;cursor:pointer;transition:background .2s;')} hoverStyle={parseStyle('background:#15241c')}>Ver perfil</Hoverable>
                          <a href={wa} target="_blank" rel="noopener" aria-label="WhatsApp" style={parseStyle('flex-shrink:0;width:40px;background:#25543b;border-radius:9px;display:flex;align-items:center;justify-content:center;')}><svg width="18" height="18" viewBox="0 0 24 24" fill="#f7f2e8"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Z"></path></svg></a>
                        </div>
                      </div>
                    </Hoverable>
                  ))}
                </div>
              </>
            )}
            {noBrokers && (
              <div style={parseStyle('background:#ece2cf;border-radius:18px;padding:48px;text-align:center;')}>
                {/* Dois vazios diferentes: filtro que nao achou ninguem, e lista
                    que chegou vazia. O segundo nao se resolve limpando filtro. */}
                {equipeVazia ? (
                  <>
                    <div style={parseStyle("font-family:'Fraunces',serif;font-size:22px;color:#15241c;margin-bottom:8px;")}>Estamos atualizando a lista de corretores.</div>
                    <p style={parseStyle('font-size:15px;color:#3f6249;font-weight:300;margin:0 0 16px;')}>Enquanto isso, fale com a Lotus no WhatsApp: a gente encaminha você para o especialista do bairro que procura.</p>
                    <a href={waLink} target="_blank" rel="noopener" style={parseStyle('display:inline-block;background:#25543b;color:#f7f2e8;font-weight:600;font-size:14px;padding:11px 22px;border-radius:30px;')}>Falar no WhatsApp</a>
                  </>
                ) : (
                  <>
                    <div style={parseStyle("font-family:'Fraunces',serif;font-size:22px;color:#15241c;margin-bottom:8px;")}>Nenhum corretor nesse filtro.</div>
                    <button onClick={() => { setFSquad('any'); setFCity('any'); setFName(''); }} style={parseStyle('margin-top:10px;background:#b18a4a;color:#15241c;font-weight:600;font-size:14px;padding:11px 22px;border:none;border-radius:30px;cursor:pointer;')}>Limpar filtros</button>
                  </>
                )}
              </div>
            )}
          </section>

          {/* CTA recrutamento */}
          <section style={parseStyle('background:#ece2cf;padding:80px 32px;')}>
            <div style={parseStyle('max-width:1000px;margin:0 auto;background:#1d3a2c;border-radius:22px;padding:clamp(36px,5vw,56px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:28px;')}>
              <div style={parseStyle('max-width:520px;')}>
                <div style={parseStyle('font-size:12.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#cdab6e;margin-bottom:14px;')}>Trabalhe na Lotus</div>
                <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(26px,3.2vw,38px);color:#f7f2e8;line-height:1.08;margin:0 0 12px;")}>Quer fazer parte do time?</h2>
                <p style={parseStyle('font-size:16px;color:rgba(247,242,232,.78);font-weight:300;line-height:1.55;margin:0;')}>A gente está sempre procurando especialistas que querem ser livres do braçal e focar no cliente.</p>
              </div>
              <Hoverable as="a" target="_top" href="/lotus-recrutamento" baseStyle={parseStyle('display:inline-flex;align-items:center;gap:8px;background:#b18a4a;color:#15241c;font-weight:600;font-size:15px;padding:14px 26px;border-radius:40px;white-space:nowrap;transition:background .2s;')} hoverStyle={parseStyle('background:#cdab6e')}>Ver vagas abertas <span>→</span></Hoverable>
            </div>
          </section>
        </div>
      )}

      {/* ============ PERFIL ============ */}
      {isProfile && sel && (
        <div>
          {/* breadcrumb */}
          <div style={parseStyle('max-width:1100px;margin:0 auto;padding:18px 32px 0;font-size:13px;color:#8aa593;')}>
            <Hoverable as="a" href="/lotus-corretores" baseStyle={parseStyle('color:#3f6249;font-size:13px;')} hoverStyle={parseStyle('color:#b18a4a')}>Corretores</Hoverable> › <span style={parseStyle('color:#15241c;')}>{sel.name}</span>
          </div>

          {/* header de perfil */}
          <section style={parseStyle('max-width:1100px;margin:0 auto;padding:24px 32px 0;display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start;')}>
            <div style={parseStyle('position:relative;aspect-ratio:4/5;border-radius:20px;overflow:hidden;background:#1d3a2c;')}>
              <ImageSlot prioridade id={sel.slot} src={sel.photoUrl || undefined} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={sel.name} initials={sel.name} />
            </div>
            <div style={parseStyle('position:sticky;top:88px;')}>
              {SQUAD_NO_DASH && (
                <div style={parseStyle('font-size:12.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#b18a4a;margin-bottom:12px;')}>{sel.squad}</div>
              )}
              <h1 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(32px,4vw,48px);color:#15241c;line-height:1.02;margin:0 0 10px;")}>{sel.name}</h1>
              {sel.creci && (
                <div style={parseStyle('display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-bottom:20px;')}>
                  <span style={parseStyle('font-size:14.5px;color:#3f6249;')}>{sel.creci}</span>
                </div>
              )}
              {/* A cidade saiu: `area` já a contém ("Jundiaí e Itupeva · Jundiaí"). */}
              <p style={parseStyle('font-size:15.5px;color:#3f6249;font-weight:300;line-height:1.55;margin:0 0 22px;')}>Especialista em <strong style={parseStyle('color:#15241c;font-weight:600;')}>{especialistaEm(sel.especialidades, sel.area)}</strong>{imoveisAtivosLabel(sel.active) ? ' · ' + imoveisAtivosLabel(sel.active) : ''}.</p>
              <div style={parseStyle('display:flex;flex-wrap:wrap;gap:10px;')}>
                <a href={sel.wa} target="_blank" rel="noopener" style={parseStyle('display:inline-flex;align-items:center;gap:8px;background:#25543b;color:#f7f2e8;font-weight:600;font-size:14.5px;padding:13px 22px;border-radius:11px;')}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Z"></path></svg>Falar no WhatsApp</a>
                <Hoverable as="a" href="#agenda" baseStyle={parseStyle('display:inline-flex;align-items:center;gap:8px;background:#b18a4a;color:#15241c;font-weight:600;font-size:14.5px;padding:13px 22px;border-radius:11px;transition:background .2s;')} hoverStyle={parseStyle('background:#cdab6e')}>Agendar conversa</Hoverable>
              </div>
            </div>
          </section>

          {/* sobre: só com bio real (CONTEUDO_REAL). */}
          {sel.bio.length > 0 && (
          <section style={parseStyle('max-width:1100px;margin:0 auto;padding:64px 32px;')}>
            <div style={parseStyle('max-width:720px;')}>
              <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(24px,3vw,34px);color:#15241c;margin:0 0 22px;")}>Sobre {sel.first}</h2>
              {sel.bio.map((bloco, i) =>
                typeof bloco === 'string' ? (
                  <p key={i} style={parseStyle('font-size:16.5px;color:#3f6249;font-weight:300;line-height:1.7;margin:0 0 18px;')}>{bloco}</p>
                ) : (
                  <div key={i}>
                    <h3 style={parseStyle("font-family:'Fraunces',serif;font-weight:400;font-size:20px;color:#15241c;margin:30px 0 14px;")}>{bloco.titulo}</h3>
                    {bloco.itens && (
                      <ul style={parseStyle('margin:0 0 18px;padding-left:20px;display:grid;gap:7px;')}>
                        {bloco.itens.map((item, j) => (
                          <li key={j} style={parseStyle('font-size:16px;color:#3f6249;font-weight:300;line-height:1.55;')}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              )}
            </div>
          </section>
          )}

          {/* especialidades */}
          <section style={parseStyle('background:#ece2cf;padding:70px 32px;')}>
            <div style={parseStyle('max-width:1100px;margin:0 auto;display:grid;grid-template-columns:1.2fr 1fr;gap:40px;align-items:center;')}>
              <div>
                <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#b18a4a;margin-bottom:18px;')}>Atuação</div>
                <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(24px,2.8vw,32px);color:#15241c;margin:0 0 22px;line-height:1.1;")}>Onde {sel.first} é referência.</h2>
                <div style={parseStyle('display:flex;flex-wrap:wrap;gap:9px;')}>
                  {sel.chips.map((c, i) => (
                    <span key={i} style={parseStyle('background:#fff;border:1px solid rgba(21,36,28,.1);color:#3f6249;font-size:13.5px;font-weight:500;padding:8px 15px;border-radius:30px;')}>{c}</span>
                  ))}
                </div>
              </div>
              <div style={parseStyle('position:relative;aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:#e7e4d7;')}>
                <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')}>
                  <rect width="400" height="300" fill="#e7e4d7"></rect>
                  <path d="M-20 80 L180 40 L420 110" stroke="#d8d2bf" strokeWidth="12" fill="none"></path>
                  <path d="M60 -20 L110 180 L80 320" stroke="#d8d2bf" strokeWidth="10" fill="none"></path>
                  <path d="M-20 210 L200 170 L420 220" stroke="#d8d2bf" strokeWidth="13" fill="none"></path>
                  <circle cx="290" cy="90" r="48" fill="#cdd9c6" opacity=".55"></circle>
                </svg>
                <div style={parseStyle('position:absolute;left:46%;top:46%;transform:translate(-50%,-100%);background:#1d3a2c;color:#f7f2e8;border:2px solid #f7f2e8;border-radius:30px;padding:6px 13px;font-size:12.5px;font-weight:700;white-space:nowrap;')}>{sel.area}</div>
              </div>
            </div>
          </section>

          {/* "Imóveis com {first}": os imóveis publicados que a pessoa captou
              (portal_imoveis.captador_id), desde 16/11/2026. Antes a seção
              mostrava três imóveis de preço inventado, e saiu; voltou com a
              carteira real. "Quem foi atendido por {first}" segue fora: os dois
              depoimentos eram de pessoas que não existem, e não há avaliações
              por corretor no banco. */}
          {imoveisDoPerfil.length > 0 && (
            <section style={parseStyle('max-width:1100px;margin:0 auto;padding:70px 32px;')}>
              <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(24px,3vw,34px);color:#15241c;margin:0 0 26px;")}>Imóveis com {sel.first}</h2>
              <div style={parseStyle('display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px;')}>
                {imoveisDoPerfil.map((im) => (
                  <Hoverable key={im.codigo} as="a" href={`/lotus-imovel/${im.codigo}`} baseStyle={parseStyle('display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden;text-decoration:none;box-shadow:0 16px 40px -30px rgba(21,36,28,.34);transition:transform .3s ease;')} hoverStyle={parseStyle('transform:translateY(-4px)')}>
                    <div style={parseStyle('position:relative;aspect-ratio:4/3;background:#1d3a2c;')}>
                      <ImageSlot src={im.img || undefined} style={parseStyle('position:absolute;inset:0;width:100%;height:100%;')} alt={`${im.type} em ${im.neighborhood}`} />
                    </div>
                    <div style={parseStyle('padding:16px 18px 18px;')}>
                      <div style={parseStyle("font-family:'Fraunces',serif;font-size:19px;color:#1d3a2c;")}>{im.price}</div>
                      <div style={parseStyle('font-size:13.5px;font-weight:600;color:#15241c;margin-top:6px;')}>{[im.type, im.beds > 0 ? `${im.beds} ${im.beds === 1 ? 'quarto' : 'quartos'}` : '', im.area > 0 ? `${im.area} m²` : ''].filter(Boolean).join(' · ')}</div>
                      <div style={parseStyle('font-size:12.5px;color:#3f6249;margin-top:3px;')}>{[im.neighborhood, im.city].filter(Boolean).join(', ')}</div>
                    </div>
                  </Hoverable>
                ))}
              </div>
            </section>
          )}

          {/* agenda / contato */}
          <section id="agenda" style={parseStyle('background:#ece2cf;padding:80px 32px;')}>
            <div style={parseStyle('max-width:1000px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start;')}>
              <div>
                <div style={parseStyle('font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#b18a4a;margin-bottom:16px;')}>Vamos conversar</div>
                <h2 style={parseStyle("font-family:'Fraunces',serif;font-weight:300;font-size:clamp(26px,3.2vw,38px);color:#15241c;line-height:1.08;margin:0 0 16px;")}>Fale direto com {sel.first}.</h2>
                <p style={parseStyle('font-size:16px;color:#3f6249;font-weight:300;line-height:1.6;margin:0 0 24px;')}>Conte o que você procura (ou o que quer vender) e {sel.first} responde pessoalmente, com a região na ponta da língua.</p>
                <a href={sel.wa} target="_blank" rel="noopener" style={parseStyle('display:inline-flex;align-items:center;gap:8px;background:#25543b;color:#f7f2e8;font-weight:600;font-size:15px;padding:14px 24px;border-radius:11px;')}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Z"></path></svg>WhatsApp direto</a>
              </div>
              <div style={parseStyle('background:#fff;border-radius:18px;padding:30px;box-shadow:0 18px 44px -34px rgba(21,36,28,.3);')}>
                {formDone && (
                  <>
                    <div style={parseStyle('text-align:center;padding:20px 0;')}><div style={parseStyle("font-family:'Fraunces',serif;font-size:22px;color:#1d3a2c;margin-bottom:8px;")}>Recebido! 🌿</div><p style={parseStyle('font-size:14px;color:#3f6249;margin:0;')}>{sel.first} vai te chamar no WhatsApp em breve.</p></div>
                  </>
                )}
                {notDone && (
                  <>
                    <form onSubmit={submitForm} style={parseStyle('display:flex;flex-direction:column;gap:11px;')}>
                      <input type="text" required placeholder="Seu nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} style={parseStyle('border:1px solid rgba(21,36,28,.16);border-radius:10px;padding:12px 13px;font-size:14px;outline:none;')} />
                      <input type="text" required placeholder="WhatsApp" value={form.whats} onChange={(e) => setForm({ ...form, whats: e.target.value })} style={parseStyle('border:1px solid rgba(21,36,28,.16);border-radius:10px;padding:12px 13px;font-size:14px;outline:none;')} />
                      <select className="lt-field" value={form.assunto} onChange={(e) => setForm({ ...form, assunto: e.target.value })} style={parseStyle('border-radius:10px;width:100%;')}><option>Quero comprar</option><option>Quero vender</option><option>Outro assunto</option></select>
                      <label style={parseStyle('display:flex;align-items:flex-start;gap:8px;font-size:11.5px;color:#3f6249;line-height:1.45;cursor:pointer;')}><input type="checkbox" required style={parseStyle('margin-top:2px;width:15px;height:15px;accent-color:#1d3a2c;')} />Concordo com a Política de Privacidade (LGPD).</label>
                      <button type="submit" style={parseStyle('background:#1d3a2c;color:#f7f2e8;font-weight:600;font-size:14.5px;padding:13px;border:none;border-radius:10px;cursor:pointer;')}>Enviar mensagem</button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* GEO / FAQ */}
          <section style={parseStyle('background:#f7f2e8;padding:80px 32px;')}>
            <div style={parseStyle('max-width:760px;margin:0 auto;')}>
              {profileFaqs.map((f, i) => (
                <div key={i} style={parseStyle('border-bottom:1px solid rgba(21,36,28,.12);')}>
                  <button onClick={f.toggle} style={parseStyle('width:100%;display:flex;align-items:center;justify-content:space-between;gap:16px;background:none;border:none;cursor:pointer;padding:20px 0;text-align:left;')}>
                    <span style={parseStyle('font-size:16px;font-weight:500;color:#15241c;')}>{f.q}</span>
                    <span style={parseStyle('font-size:22px;color:#b18a4a;font-weight:300;')}>{f.sign}</span>
                  </button>
                  {f.open && (<p style={parseStyle('font-size:15px;color:#3f6249;font-weight:300;line-height:1.6;margin:0;padding:0 0 20px;')}>{f.a}</p>)}
                </div>
              ))}
              <div style={parseStyle('margin-top:36px;text-align:center;')}>
                <Hoverable as="a" href="/lotus-corretores" baseStyle={parseStyle('display:inline-block;background:none;border:1px solid rgba(21,36,28,.2);color:#1d3a2c;font-weight:600;font-size:14.5px;padding:12px 26px;border-radius:40px;cursor:pointer;')} hoverStyle={parseStyle('background:#ece2cf')}>← Ver todos os corretores</Hoverable>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* FOOTER */}
      <footer data-rodape-portal="" style={parseStyle('background:#15241c;padding:72px 32px 36px;position:relative;overflow:hidden;')}>
        <div style={parseStyle('position:absolute;inset:0;opacity:.04;mix-blend-mode:overlay;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'140\' height=\'140\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E");')}></div>
        <div style={parseStyle('max-width:1200px;margin:0 auto;position:relative;')}>
          <div style={parseStyle('display:grid;grid-template-columns:1.6fr 1fr 1fr 1fr;gap:40px;padding-bottom:48px;border-bottom:1px solid rgba(247,242,232,.12);')}>
            <div>
              <div style={parseStyle('display:flex;align-items:center;gap:12px;margin-bottom:18px;')}>
                <img {...logoLotus()} alt="Lotus Brokers" width={800} height={300} loading="lazy" style={{ height: 34, width: 'auto', display: 'block' }} />
              </div>
              <p style={parseStyle("font-family:'Fraunces',serif;font-style:italic;font-weight:300;font-size:19px;color:rgba(247,242,232,.85);line-height:1.35;max-width:300px;margin:0 0 18px;")}>Grandes histórias têm endereço.</p>
              <p style={parseStyle('font-size:13.5px;color:rgba(247,242,232,.55);line-height:1.6;margin:0;')}>Consultoria imobiliária para compra, venda e investimento em imóveis de médio e alto padrão em Jundiaí, Itupeva e região.</p>
            </div>
            <div>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#cdab6e;margin-bottom:18px;')}>A Lotus</div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:12px;font-size:14.5px;color:rgba(247,242,232,.72);')}>
                <Hoverable as="a" target="_top" href="/lotus-sobre" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Sobre nós</Hoverable>
                <Hoverable as="a" target="_top" href="/lotus-corretores" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Corretores</Hoverable>
                <Hoverable as="a" target="_top" href="/lotus-recrutamento" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Seja um corretor</Hoverable>
                <Hoverable as="a" href={waLink} target="_blank" rel="noopener" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Contato</Hoverable>
              </div>
            </div>
            <div>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#cdab6e;margin-bottom:18px;')}>Serviços</div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:12px;font-size:14.5px;color:rgba(247,242,232,.72);')}>
                <Hoverable as="a" target="_top" href="/lotus-lancamentos" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Lançamentos</Hoverable>
                <Hoverable as="a" target="_top" href="/construtoras" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Construtoras</Hoverable>
                <Hoverable as="a" target="_top" href="/lotus-busca" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Comprar</Hoverable>
                <Hoverable as="a" target="_top" href="/lotus-simuladores" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Financiamento e bancos</Hoverable>
                <Hoverable as="a" target="_top" href="/lotus-anunciar" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Anunciar imóvel</Hoverable>
                <Hoverable as="a" target="_top" href="/lotus-bairro" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Bairros</Hoverable>
                <Hoverable as="a" target="_top" href="/#blog" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Blog</Hoverable>
              </div>
            </div>
            <div>
              <div style={parseStyle('font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#cdab6e;margin-bottom:18px;')}>Políticas</div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:12px;font-size:14.5px;color:rgba(247,242,232,.72);')}>
                <Hoverable as="a" href="/lotus-privacidade" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Privacidade (LGPD)</Hoverable>
                <Hoverable as="a" href="/lotus-termos" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Termos de uso</Hoverable>
                <Hoverable as="a" href="/lotus-cookies" target="_top" baseStyle={parseStyle('transition:color .2s;')} hoverStyle={parseStyle('color:#cdab6e')}>Cookies</Hoverable>
              </div>
            </div>
          </div>
          <div style={parseStyle('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;padding-top:26px;font-size:13px;color:rgba(247,242,232,.5);')}>
            <div>{footerLegalLine()}</div>
            <div style={parseStyle('display:flex;gap:12px;align-items:center;')}>
              <Hoverable as="a" href="https://www.facebook.com/profile.php?id=61587132887416&locale=pt_BR" target="_blank" rel="noopener" aria-label="Facebook" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.5l.5-3H14V9.5c0-.3.2-.5.5-.5H14z"></path></svg></Hoverable>
              <Hoverable as="a" href="https://www.youtube.com/@LotusBrokersImobili%C3%A1ria" target="_blank" rel="noopener" aria-label="YouTube" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12s0-3-.4-4.3a2.6 2.6 0 0 0-1.8-1.9C18 5.4 12 5.4 12 5.4s-6 0-7.8.4A2.6 2.6 0 0 0 2.4 7.7C2 9 2 12 2 12s0 3 .4 4.3a2.6 2.6 0 0 0 1.8 1.9c1.8.4 7.8.4 7.8.4s6 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.9C22 15 22 12 22 12zm-12 2.6V9.4l5 2.6-5 2.6z"></path></svg></Hoverable>
              <Hoverable as="a" href="https://www.instagram.com/lotusbrokers_/" target="_blank" rel="noopener" aria-label="Instagram" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"></circle></svg></Hoverable>
              <Hoverable as="a" href="https://www.tiktok.com/@lotusbrokers" target="_blank" rel="noopener" aria-label="TikTok" baseStyle={parseStyle('width:40px;height:40px;border-radius:50%;border:1px solid rgba(247,242,232,.25);display:flex;align-items:center;justify-content:center;color:rgba(247,242,232,.8);transition:all .2s;')} hoverStyle={parseStyle('color:#15241c;background:#cdab6e;border-color:#cdab6e')}><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M16 3c.3 2.1 1.5 3.6 3.5 3.9v2.6c-1.3.1-2.5-.3-3.5-1v5.8c0 3.3-2.4 5.7-5.5 5.7A5.4 5.4 0 0 1 5 14.7c0-3 2.3-5.3 5.4-5.1v2.7c-.4-.1-.8-.2-1.2-.1-1.3.2-2.1 1.2-2 2.6.1 1.3 1.1 2.1 2.4 2 .1 0 .2 0 .3-.1 1.1-.3 1.6-1.1 1.6-2.4V3H16z"></path></svg></Hoverable>
            </div>
          </div>
        </div>
      </footer>

      <a href={waLink} target="_blank" rel="noopener" aria-label="WhatsApp" style={parseStyle('position:fixed;right:22px;bottom:22px;z-index:75;width:54px;height:54px;border-radius:50%;background:#25543b;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 34px -10px rgba(21,36,28,.6);')}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#f7f2e8"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.7-1.2-4.4-3.9-4.6-4.1-.1-.2-1-1.4-1-2.6 0-1.2.6-1.8.9-2.1.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.5l-.3.4c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z"></path></svg>
      </a>
    </div>
  );
}
