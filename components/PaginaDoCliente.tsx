'use client';

/**
 * A página do cliente (/<slug>/<token>), Fase 1 do Site do Cliente.
 *
 * Três papéis (lib/cliente-permissoes): o cliente vê tudo, favorita, vota e
 * compartilha; o convidado (quem decide junto) vê os imóveis e vota; quem só
 * tem o link de convite diz o nome antes de entrar. A rota já entrega a página
 * filtrada pelo papel: o que o convidado não vê nem chega ao navegador.
 *
 * Rastreamento: só do cliente e só depois do "Aceitar" (LGPD), em segundo
 * plano por sendBeacon. Nada aqui espera o registro de um evento.
 *
 * Prévia (?previa=1): o corretor confere a página pelo editor dele. Nada é
 * gravado, para a visita dele não contar como do cliente, nem ele aceitar o
 * registro de visitas no lugar do cliente.
 */
import { useEffect, useRef, useState } from 'react';
import type { ImovelDaPagina, PaginaDoCliente as Pagina, VotoDaPagina } from '@/lib/cliente-tipos';
import { imagemOtimizada, logoLotus } from '@/lib/imagem-otimizada';
import { SITE } from '@/lib/site';

export type CartaoDoImovel = ImovelDaPagina & {
  tipo: string;
  preco: string;
  quartos: number;
  area: number;
  bairro: string;
  cidade: string;
  foto: string | null;
};

const COR = { verde: '#1d3a2c', escuro: '#15241c', dourado: '#b18a4a', creme: '#f7f2e8', bege: '#ece2cf', texto: '#3f6249', suave: '#8aa593' };
const SERIFA = "'Fraunces',serif";

function chaveNova(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function enviar(corpo: Record<string, unknown>): Promise<{ ok: boolean; token?: string } | null> {
  try {
    const r = await fetch('/api/cliente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    return (await r.json()) as { ok: boolean; token?: string };
  } catch {
    return null;
  }
}

/** Evento em segundo plano. Falhou, paciência: a página segue igual. */
function registrar(token: string, tipo: string, codigo: string | null = null, duracaoMs: number | null = null) {
  const corpo = JSON.stringify({ acao: 'evento', token, tipo, codigo, duracaoMs, chave: chaveNova() });
  try {
    if (navigator.sendBeacon?.('/api/cliente', new Blob([corpo], { type: 'application/json' }))) return;
  } catch {
    // sem sendBeacon: cai no fetch abaixo
  }
  void fetch('/api/cliente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true }).catch(() => {});
}

const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const dataBr = (iso: string) => {
  const [a, m, d] = iso.split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
};
const iniciais = (nome: string) => nome.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export default function PaginaDoCliente({
  pagina,
  token,
  cartoes,
  linkDaProposta = null,
  previa = false,
}: {
  pagina: Pagina;
  token: string;
  cartoes: CartaoDoImovel[];
  /** Fase 3: endereço da página da proposta, só quando ela existe e só para o cliente. */
  linkDaProposta?: string | null;
  previa?: boolean;
}) {
  const ehCliente = pagina.papel === 'cliente';
  const ehConvite = pagina.papel === 'convite';
  const euConvidado = pagina.convidado?.id ?? null;
  const meuNome = pagina.convidado?.nome ?? pagina.primeiro_nome;

  const [favoritos, setFavoritos] = useState<string[]>(pagina.favoritos);
  const [votos, setVotos] = useState<VotoDaPagina[]>(pagina.votos);
  const [consentiu, setConsentiu] = useState(Boolean(pagina.consentimento_em));
  const [dispensou, setDispensou] = useState(false);
  const [removida, setRemovida] = useState(false);
  const [nome, setNome] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState('');

  const rastrear = ehCliente && consentiu && !previa;
  const gravar: typeof enviar = previa ? async () => ({ ok: true }) : enviar;
  const abriuRegistrado = useRef(false);

  // O ?previa=1 sai da barra de endereço: se o corretor copiar dali o link para
  // o cliente, vai o link normal, em que a lista dele é gravada.
  useEffect(() => {
    if (previa) window.history.replaceState(null, '', window.location.pathname);
  }, [previa]);

  // Abertura: uma por carregamento, só com consentimento. Vai junto o imóvel
  // principal, que é o que o aviso ao corretor cita.
  useEffect(() => {
    if (!rastrear || abriuRegistrado.current) return;
    abriuRegistrado.current = true;
    registrar(token, 'abriu', favoritos[0] ?? cartoes[0]?.codigo ?? null);
  }, [rastrear, token, favoritos, cartoes]);

  // Tempo em cada imóvel: conta enquanto o cartão está pelo menos 60% na tela.
  useEffect(() => {
    if (!rastrear || typeof IntersectionObserver === 'undefined') return;
    const inicio = new Map<string, number>();
    const vistos = new Set<string>();
    const fechar = (codigo: string) => {
      const t0 = inicio.get(codigo);
      if (t0 === undefined) return;
      inicio.delete(codigo);
      const ms = Date.now() - t0;
      if (ms >= 2000) registrar(token, 'tempo_imovel', codigo, Math.min(ms, 3_600_000));
    };
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          const codigo = (e.target as HTMLElement).dataset.codigo;
          if (!codigo) continue;
          if (e.isIntersecting) {
            inicio.set(codigo, Date.now());
            if (!vistos.has(codigo)) {
              vistos.add(codigo);
              registrar(token, 'viu_imovel', codigo);
            }
          } else fechar(codigo);
        }
      },
      { threshold: 0.6 },
    );
    document.querySelectorAll<HTMLElement>('[data-codigo]').forEach((el) => obs.observe(el));
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') [...inicio.keys()].forEach(fechar);
    };
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      obs.disconnect();
      document.removeEventListener('visibilitychange', aoEsconder);
      [...inicio.keys()].forEach(fechar);
    };
  }, [rastrear, token]);

  async function aceitar(aceito: boolean) {
    if (!aceito) {
      setDispensou(true);
      return;
    }
    const r = await gravar({ acao: 'consentir', token, aceito: true });
    if (r?.ok) setConsentiu(true);
  }

  async function alternarFavorito(codigo: string) {
    const era = favoritos.includes(codigo);
    setFavoritos(era ? favoritos.filter((c) => c !== codigo) : [...favoritos, codigo]);
    const r = await gravar({ acao: 'favoritar', token, codigo, favorito: !era });
    if (!r?.ok) setFavoritos(favoritos);
    else if (rastrear) registrar(token, era ? 'desfavoritou' : 'favoritou', codigo);
  }

  async function mover(codigo: string, passo: -1 | 1) {
    const i = favoritos.indexOf(codigo);
    const j = i + passo;
    if (i < 0 || j < 0 || j >= favoritos.length) return;
    const nova = [...favoritos];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    setFavoritos(nova);
    const r = await gravar({ acao: 'reordenar', token, codigos: nova });
    if (!r?.ok) setFavoritos(favoritos);
  }

  async function votar(codigo: string, voto: 1 | -1) {
    const meu = votos.find((v) => v.codigo === codigo && v.convidado_id === euConvidado);
    const novo = meu?.voto === voto ? 0 : voto;
    const antes = votos;
    const sem = votos.filter((v) => !(v.codigo === codigo && v.convidado_id === euConvidado));
    setVotos(novo === 0 ? sem : [...sem, { codigo, voto: novo, convidado_id: euConvidado, quem: meuNome }]);
    const r = await gravar({ acao: 'votar', token, codigo, voto: novo });
    if (!r?.ok) setVotos(antes);
    else if (rastrear || pagina.papel === 'convidado') registrar(token, 'votou', codigo);
  }

  async function compartilhar() {
    if (!pagina.token_convite) return;
    const url = `${window.location.origin}/${pagina.slug}/${pagina.token_convite}`;
    const texto = `Me ajuda a escolher? Veja minha seleção de imóveis na Lotus: ${url}`;
    if (rastrear) registrar(token, 'compartilhou');
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Minha seleção de imóveis', text: 'Me ajuda a escolher?', url });
        return;
      } catch {
        // cancelado ou sem suporte: vai pelo WhatsApp
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  }

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setEntrando(true);
    setErro('');
    const r = await enviar({ acao: 'entrar', token, nome: nome.trim() });
    if (r?.ok && r.token) {
      window.location.href = `/${pagina.slug}/${r.token}`;
      return;
    }
    setEntrando(false);
    setErro('Não deu para entrar agora. Tente de novo em instantes.');
  }

  async function remover() {
    if (!window.confirm('Remover a sua página? Ela sai do ar na hora, para você e para quem você convidou.')) return;
    const r = await enviar({ acao: 'remover', token });
    if (r?.ok) setRemovida(true);
  }

  const whatsapp = `https://wa.me/${SITE.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Olá! Vi a seleção de imóveis que ${pagina.corretor?.nome ?? 'a Lotus'} montou para mim.`,
  )}`;
  const logo = logoLotus();
  const porCodigo = new Map(cartoes.map((c) => [c.codigo, c]));

  if (removida) {
    return (
      <main style={{ minHeight: '100vh', background: COR.creme, display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
        <div>
          <h1 style={{ fontFamily: SERIFA, fontWeight: 300, color: COR.escuro, fontSize: 28 }}>Sua página foi removida.</h1>
          <p style={{ color: COR.texto }}>Ela já saiu do ar, para você e para quem você convidou. Se mudar de ideia, é só chamar.</p>
        </div>
      </main>
    );
  }

  return (
    <div style={{ background: COR.creme, minHeight: '100vh', color: COR.escuro }}>
      {previa && (
        <p style={{ margin: 0, padding: '10px 16px', background: COR.bege, textAlign: 'center', fontSize: 14 }}>
          <strong>Prévia do corretor.</strong> É assim que o cliente vê. O que você clicar aqui não fica gravado.
        </p>
      )}
      <header style={{ background: COR.verde, padding: '14px 16px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <img src={logo.src} srcSet={logo.srcSet} sizes={logo.sizes} alt="Lotus Brokers" style={{ height: 30, width: 'auto' }} />
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" style={{ color: COR.creme, fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
            WhatsApp
          </a>
        </div>
      </header>

      <main style={{ maxWidth: 720, margin: '0 auto', padding: '28px 16px 64px' }}>
        <p style={{ fontSize: 12.5, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase', color: COR.dourado, margin: '0 0 10px' }}>
          Seleção de imóveis
        </p>
        <h1 style={{ fontFamily: SERIFA, fontWeight: 300, fontSize: 'clamp(28px,7vw,40px)', lineHeight: 1.08, margin: '0 0 14px' }}>
          {ehCliente
            ? `Olá, ${pagina.primeiro_nome}. Estes imóveis foram escolhidos para você.`
            : pagina.papel === 'convidado'
              ? `Oi, ${meuNome}! ${pagina.primeiro_nome} quer a sua opinião.`
              : `${pagina.primeiro_nome} quer a sua opinião sobre estes imóveis.`}
        </h1>

        {pagina.corretor && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }}>
            <div style={{ width: 46, height: 46, borderRadius: '50%', background: COR.verde, color: COR.creme, display: 'grid', placeItems: 'center', overflow: 'hidden', flexShrink: 0, fontWeight: 600 }}>
              {pagina.corretor.foto ? (
                <img src={imagemOtimizada(pagina.corretor.foto, [128]).src} alt={pagina.corretor.nome} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                iniciais(pagina.corretor.nome)
              )}
            </div>
            <div style={{ fontSize: 14.5, color: COR.texto }}>
              Seleção de <strong style={{ color: COR.escuro }}>{pagina.corretor.nome}</strong>, Lotus Brokers
            </div>
          </div>
        )}

        {pagina.mensagem && (
          <blockquote style={{ margin: '0 0 22px', padding: '14px 18px', background: '#fff', borderLeft: `3px solid ${COR.dourado}`, borderRadius: 10, color: COR.texto, fontSize: 15.5, lineHeight: 1.55 }}>
            {pagina.mensagem}
          </blockquote>
        )}

        {ehCliente && linkDaProposta && (
          <a
            href={linkDaProposta}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: COR.verde, color: COR.creme, borderRadius: 14, padding: '14px 16px', margin: '0 0 22px', textDecoration: 'none', fontSize: 15 }}
          >
            <span>Sua proposta está andando.</span>
            <strong style={{ color: COR.bege, whiteSpace: 'nowrap' }}>Ver a proposta →</strong>
          </a>
        )}

        {ehCliente && !consentiu && !dispensou && (
          <div role="region" aria-label="Registro de visitas" style={{ background: COR.verde, color: COR.creme, borderRadius: 14, padding: 16, margin: '0 0 22px', fontSize: 14, lineHeight: 1.5 }}>
            Para {pagina.corretor?.nome ?? 'a Lotus'} te atender melhor, esta página pode registrar quais imóveis você vê e por quanto tempo. Só a Lotus vê esses
            dados. <a href="/lotus-privacidade" style={{ color: COR.bege }}>Privacidade</a>
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button type="button" onClick={() => aceitar(true)} style={{ background: COR.dourado, color: COR.escuro, border: 0, borderRadius: 30, padding: '10px 18px', fontWeight: 600, cursor: 'pointer' }}>
                Aceitar
              </button>
              <button type="button" onClick={() => aceitar(false)} style={{ background: 'transparent', color: COR.creme, border: `1px solid ${COR.bege}`, borderRadius: 30, padding: '10px 18px', cursor: 'pointer' }}>
                Agora não
              </button>
            </div>
          </div>
        )}

        {ehConvite && (
          <form onSubmit={entrar} style={{ background: '#fff', borderRadius: 14, padding: 16, margin: '0 0 22px' }}>
            <label htmlFor="nome-convidado" style={{ display: 'block', fontSize: 15, fontWeight: 600, marginBottom: 8 }}>
              Como você se chama? Assim {pagina.primeiro_nome} sabe quem votou.
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input id="nome-convidado" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required placeholder="Seu nome"
                style={{ flex: 1, minWidth: 0, border: '1px solid rgba(21,36,28,.2)', borderRadius: 10, padding: '11px 12px', fontSize: 16 }} />
              <button type="submit" disabled={entrando} style={{ background: COR.verde, color: COR.creme, border: 0, borderRadius: 10, padding: '0 18px', fontWeight: 600, cursor: 'pointer' }}>
                Entrar
              </button>
            </div>
            {erro && <p style={{ color: '#9a3b2f', fontSize: 13.5, margin: '8px 0 0' }}>{erro}</p>}
          </form>
        )}

        <div style={{ display: 'grid', gap: 22 }}>
          {cartoes.map((c, i) => {
            const favorito = favoritos.includes(c.codigo);
            const doImovel = votos.filter((v) => v.codigo === c.codigo);
            const meu = doImovel.find((v) => v.convidado_id === euConvidado)?.voto ?? 0;
            const gostaram = doImovel.filter((v) => v.voto === 1).map((v) => v.quem);
            const naoGostaram = doImovel.filter((v) => v.voto === -1).map((v) => v.quem);
            const foto = c.foto ? imagemOtimizada(c.foto, [640, 1080]) : null;
            return (
              <article key={c.codigo} data-codigo={c.codigo} style={{ background: '#fff', borderRadius: 18, overflow: 'hidden', boxShadow: '0 16px 40px -32px rgba(21,36,28,.4)' }}>
                <div style={{ position: 'relative', aspectRatio: '4/3', background: COR.verde }}>
                  {foto && (
                    <img src={foto.src} srcSet={foto.srcSet} sizes="(max-width: 720px) 100vw, 688px" alt={`${c.tipo} em ${c.bairro}`}
                      loading={i === 0 ? 'eager' : 'lazy'} decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                </div>
                <div style={{ padding: '16px 18px 18px' }}>
                  <div style={{ fontFamily: SERIFA, fontSize: 24, color: COR.verde }}>{c.preco}</div>
                  <div style={{ fontSize: 14.5, fontWeight: 600, marginTop: 4 }}>
                    {[c.tipo, c.quartos > 0 ? `${c.quartos} ${c.quartos === 1 ? 'quarto' : 'quartos'}` : '', c.area > 0 ? `${c.area} m²` : ''].filter(Boolean).join(' · ')}
                  </div>
                  <div style={{ fontSize: 13.5, color: COR.texto, marginTop: 2 }}>{[c.bairro, c.cidade].filter(Boolean).join(', ')}</div>

                  {c.por_que_combina && (
                    <p style={{ fontSize: 15, color: COR.texto, lineHeight: 1.55, margin: '12px 0 0' }}>
                      <strong style={{ color: COR.escuro }}>Por que combina com você: </strong>
                      {c.por_que_combina}
                    </p>
                  )}

                  {c.simulacao && (
                    <div style={{ background: COR.creme, borderRadius: 12, padding: '12px 14px', marginTop: 12, fontSize: 14, color: COR.texto, lineHeight: 1.5 }}>
                      <strong style={{ color: COR.escuro }}>Simulação {c.simulacao.banco}</strong>, {dataBr(c.simulacao.feita_em)}: entrada de {reais(c.simulacao.entrada)} e parcela de{' '}
                      {reais(c.simulacao.parcela)} em {c.simulacao.prazo_meses} meses{c.simulacao.sistema ? ` (${c.simulacao.sistema})` : ''}.
                      <div style={{ fontSize: 12.5, color: COR.suave, marginTop: 4 }}>Simulação anexada à seleção. As condições só valem depois da aprovação do crédito.</div>
                    </div>
                  )}

                  {!ehConvite && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                      {ehCliente && (
                        <button type="button" onClick={() => alternarFavorito(c.codigo)} aria-pressed={favorito}
                          style={{ border: `1px solid ${favorito ? COR.dourado : 'rgba(21,36,28,.2)'}`, background: favorito ? COR.dourado : '#fff', color: COR.escuro, borderRadius: 30, padding: '9px 14px', fontWeight: 600, cursor: 'pointer' }}>
                          {favorito ? '★ Na minha lista' : '☆ Adicionar à lista'}
                        </button>
                      )}
                      <button type="button" onClick={() => votar(c.codigo, 1)} aria-pressed={meu === 1} aria-label="Gostei"
                        style={{ border: '1px solid rgba(21,36,28,.2)', background: meu === 1 ? COR.bege : '#fff', borderRadius: 30, padding: '9px 14px', cursor: 'pointer' }}>
                        ❤️ {gostaram.length || ''}
                      </button>
                      <button type="button" onClick={() => votar(c.codigo, -1)} aria-pressed={meu === -1} aria-label="Não gostei"
                        style={{ border: '1px solid rgba(21,36,28,.2)', background: meu === -1 ? COR.bege : '#fff', borderRadius: 30, padding: '9px 14px', cursor: 'pointer' }}>
                        👎 {naoGostaram.length || ''}
                      </button>
                    </div>
                  )}
                  {(gostaram.length > 0 || naoGostaram.length > 0) && (
                    <div style={{ fontSize: 13, color: COR.texto, marginTop: 8 }}>
                      {gostaram.length > 0 && <span>❤️ {gostaram.join(', ')} </span>}
                      {naoGostaram.length > 0 && <span>👎 {naoGostaram.join(', ')}</span>}
                    </div>
                  )}

                  <a href={`/lotus-imovel/${c.codigo}`} style={{ display: 'inline-block', marginTop: 14, color: COR.verde, fontWeight: 600, fontSize: 14.5 }}>
                    Ver fotos e detalhes do {c.codigo} →
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {ehCliente && favoritos.length > 0 && (
          <div role="region" aria-label="Minha lista" style={{ marginTop: 34 }}>
            <h2 style={{ fontFamily: SERIFA, fontWeight: 300, fontSize: 26, margin: '0 0 12px' }}>Minha lista</h2>
            <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
              {favoritos.map((codigo, i) => {
                const c = porCodigo.get(codigo);
                return (
                  <li key={codigo} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', borderRadius: 12, padding: '10px 12px' }}>
                    <span style={{ fontFamily: SERIFA, color: COR.dourado, width: 18 }}>{i + 1}</span>
                    <span style={{ flex: 1, fontSize: 14.5 }}>
                      <strong>{codigo}</strong>
                      {c ? ` · ${c.preco} · ${c.bairro}` : ''}
                    </span>
                    <button type="button" onClick={() => mover(codigo, -1)} disabled={i === 0} aria-label={`Subir ${codigo}`} style={{ border: 0, background: 'none', cursor: 'pointer', fontSize: 18 }}>↑</button>
                    <button type="button" onClick={() => mover(codigo, 1)} disabled={i === favoritos.length - 1} aria-label={`Descer ${codigo}`} style={{ border: 0, background: 'none', cursor: 'pointer', fontSize: 18 }}>↓</button>
                    <button type="button" onClick={() => alternarFavorito(codigo)} aria-label={`Tirar ${codigo} da lista`} style={{ border: 0, background: 'none', cursor: 'pointer', fontSize: 16, color: COR.texto }}>✕</button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {ehCliente && pagina.token_convite && (
          <div role="region" aria-label="Convidar alguém" style={{ marginTop: 34, background: COR.verde, color: COR.creme, borderRadius: 18, padding: 20 }}>
            <h2 style={{ fontFamily: SERIFA, fontWeight: 300, fontSize: 24, margin: '0 0 8px' }}>Decide junto com alguém?</h2>
            <p style={{ margin: '0 0 14px', fontSize: 14.5, lineHeight: 1.5, color: 'rgba(247,242,232,.85)' }}>
              Mande a seleção para quem escolhe com você. Cada um marca ❤️ ou 👎, e você vê quem votou o quê. Quem você convidar não vê as simulações.
            </p>
            <button type="button" onClick={compartilhar} style={{ background: COR.dourado, color: COR.escuro, border: 0, borderRadius: 30, padding: '12px 20px', fontWeight: 700, cursor: 'pointer' }}>
              Compartilhar a seleção
            </button>
          </div>
        )}

        <div style={{ marginTop: 34, textAlign: 'center' }}>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer"
            style={{ display: 'inline-block', background: COR.verde, color: COR.creme, borderRadius: 30, padding: '13px 24px', fontWeight: 600, textDecoration: 'none' }}>
            Falar com {pagina.corretor?.nome ?? 'a Lotus'} no WhatsApp
          </a>
        </div>

        <footer style={{ marginTop: 40, fontSize: 12.5, color: COR.suave, textAlign: 'center', lineHeight: 1.6 }}>
          Página pessoal, fora das buscas. <a href="/lotus-privacidade" style={{ color: COR.texto }}>Privacidade</a>
          {ehCliente && !previa && (
            <>
              {' · '}
              <button type="button" onClick={remover} style={{ border: 0, background: 'none', color: COR.texto, textDecoration: 'underline', cursor: 'pointer', fontSize: 12.5, padding: 0 }}>
                Remover minha página
              </button>
            </>
          )}
        </footer>
      </main>
    </div>
  );
}
