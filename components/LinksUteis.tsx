/**
 * /links-uteis: os links oficiais da Lotus numa página só, para a bio do
 * Instagram. Veio do arquivo "Lotus Links.html" (Claude Design), publicado a
 * pedido da Lotus em 08/12/2026: textos, ordem e desenho são os dele. A lista
 * de lançamentos, um a um, entrou em 31/12/2026, também a pedido da Lotus.
 *
 * Página do site abre na mesma aba, para o "voltar" trazer de volta para cá; o
 * que é de fora (WhatsApp, redes, Google) abre em outra. É <a>, e não o Link do
 * Next, que baixaria de antemão as páginas do site (são mais de quarenta com os
 * lançamentos) no 4G de quem veio abrir uma.
 */
import { NOTA_NO_GOOGLE, notaComVirgula } from '@/lib/depoimentos';
import { LARGURAS_CAPA_EM_TELA_CHEIA, imagemOtimizada } from '@/lib/imagem-otimizada';
import type { LancamentoNosLinks } from '@/lib/links-uteis';
import { PERFIL_GOOGLE, SITE } from '@/lib/site';
import { falarComALotus } from './favoritos/whatsapp';
import s from './LinksUteis.module.css';

const INSTAGRAM = 'https://www.instagram.com/lotusbrokers_/';
const YOUTUBE = 'https://www.youtube.com/@LotusBrokersImobili%C3%A1ria';
const TIKTOK = 'https://www.tiktok.com/@lotusbrokers';
const FACEBOOK = 'https://www.facebook.com/profile.php?id=61587132887416';
const LINKEDIN = 'https://www.linkedin.com/company/imobiliarialotusbrokers/';
const ESPECIALISTA = falarComALotus('Oi! Vim pelo Instagram da Lotus e quero falar com um especialista.');

/** Desenhos de 24x24 na cor do texto em volta. */
const DESENHOS = {
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
    </g>
  ),
  youtube: <path d="M22 12s0-3-.4-4.3a2.6 2.6 0 0 0-1.8-1.9C18 5.4 12 5.4 12 5.4s-6 0-7.8.4A2.6 2.6 0 0 0 2.4 7.7C2 9 2 12 2 12s0 3 .4 4.3a2.6 2.6 0 0 0 1.8 1.9c1.8.4 7.8.4 7.8.4s6 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.9C22 15 22 12 22 12zm-12 2.6V9.4l5 2.6-5 2.6z" />,
  tiktok: <path d="M16 3c.3 2.1 1.5 3.6 3.5 3.9v2.6c-1.3.1-2.5-.3-3.5-1v5.8c0 3.3-2.4 5.7-5.5 5.7A5.4 5.4 0 0 1 5 14.7c0-3 2.3-5.3 5.4-5.1v2.7c-.4-.1-.8-.2-1.2-.1-1.3.2-2.1 1.2-2 2.6.1 1.3 1.1 2.1 2.4 2 1.1-.2 1.9-1.1 1.9-2.4V3H16z" />,
  facebook: <path d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.5l.5-3H14V9.5c0-.3.2-.5.5-.5H14z" />,
  linkedin: <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z" />,
  whatsapp: <path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.7-1.2-4.4-3.9-4.6-4.1-.1-.2-1-1.4-1-2.6 0-1.2.6-1.8.9-2.1.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.5l-.3.4c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z" />,
  balao: <path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Z" />,
  estrela: <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" />,
};
type Desenho = keyof typeof DESENHOS;

function Icone({ desenho, tamanho }: { desenho: Desenho; tamanho: number }) {
  return (
    <svg aria-hidden="true" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="currentColor">
      {DESENHOS[desenho]}
    </svg>
  );
}

const Seta = () => <span aria-hidden="true">→</span>;

/** Endereço do site na mesma aba; o de fora, em outra. */
const abre = (href: string) => (href.startsWith('/') ? { href } : { href, target: '_blank', rel: 'noopener' });

function Redonda({ href, nome, desenho, tamanho }: { href: string; nome: string; desenho: Desenho; tamanho: number }) {
  return (
    <a {...abre(href)} aria-label={nome}>
      <Icone desenho={desenho} tamanho={tamanho} />
    </a>
  );
}

function Quadro({ href, titulo, nota }: { href: string; titulo: string; nota: string }) {
  return (
    <a {...abre(href)} className={s.vidro}>
      <strong>{titulo}</strong> <span>{nota}</span>
    </a>
  );
}

function Linha({ href, titulo, nota, desenho }: { href: string; titulo: string; nota: string; desenho?: Desenho }) {
  return (
    <a {...abre(href)} className={`${s.vidro} ${s.linha}`}>
      {desenho && <Icone desenho={desenho} tamanho={19} />}
      <strong>{titulo}</strong> <span className={s.nota}>{nota}</span>
      <Seta />
    </a>
  );
}

function Rede({ href, nome, desenho, tamanho }: { href: string; nome: string; desenho: Desenho; tamanho: number }) {
  return (
    <a {...abre(href)} className={s.vidro}>
      <Icone desenho={desenho} tamanho={tamanho} />
      {nome}
    </a>
  );
}

export default function LinksUteis({ lancamentos }: { lancamentos: LancamentoNosLinks[] }) {
  return (
    <main className={s.pagina}>
      <div className={s.topo}>
        <img {...imagemOtimizada('/home-hero-jundiai.jpg', LARGURAS_CAPA_EM_TELA_CHEIA)} sizes="100vw" alt="Vista aérea de Jundiaí ao amanhecer" fetchPriority="high" className={s.foto} />
        <div className={s.veu} />
        <div className={s.abertura}>
          <img {...imagemOtimizada('/logo-lotus-dourado.png', [256, 384, 640], 90)} sizes="220px" width={800} height={300} alt="Lotus Brokers" className={s.logo} />
          <p className={s.sobretitulo}>Imobiliária em Jundiaí e Itupeva</p>
          <h1>
            Grandes histórias <em>têm endereço</em>
          </h1>
          <p className={s.chamada}>Comprar, vender ou investir com estratégia, clareza e segurança — com especialistas que conhecem cada bairro.</p>
          <div className={s.redondas}>
            <Redonda href={INSTAGRAM} nome="Instagram" desenho="instagram" tamanho={17} />
            <Redonda href={YOUTUBE} nome="YouTube" desenho="youtube" tamanho={18} />
            <Redonda href={TIKTOK} nome="TikTok" desenho="tiktok" tamanho={15} />
            <Redonda href={FACEBOOK} nome="Facebook" desenho="facebook" tamanho={16} />
            <Redonda href={ESPECIALISTA} nome="WhatsApp" desenho="whatsapp" tamanho={17} />
          </div>
        </div>
      </div>

      <div className={s.links}>
        <a {...abre(ESPECIALISTA)} className={s.principal}>
          <Icone desenho="balao" tamanho={22} />
          <strong>Falar com um especialista</strong>
          <Seta />
        </a>

        <h2>Imóveis</h2>
        <div className={s.quadros}>
          <Quadro href="/lotus-busca" titulo="Prontos" nota="Chave na mão" />
          <Quadro href="/lotus-lancamentos" titulo="Lançamentos" nota="Da planta à chave" />
          <Quadro href={falarComALotus('Oi! Vim pelo Instagram da Lotus e quero investir em imóveis.')} titulo="Investir" nota="Renda e valor" />
        </div>
        <Linha href="/lotus-anunciar" titulo="Anuncie conosco" nota="avaliação grátis" />

        {lancamentos.length > 0 && (
          <>
            <h2>Todos os lançamentos</h2>
            <ul className={s.lancamentos}>
              {lancamentos.map(({ nome, lugar, href }) => (
                <li key={href}>
                  <a {...abre(href)} className={s.vidro}>
                    <strong>{nome}</strong> <span>{lugar}</span>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}

        <h2>Atendimento</h2>
        <Linha href={falarComALotus('Oi Lia! Vim pelo Instagram da Lotus.')} titulo="Falar com a Lia" nota="WhatsApp" desenho="balao" />
        <Linha href={PERFIL_GOOGLE.avaliar} titulo="Avalie no Google" nota={`${notaComVirgula(NOTA_NO_GOOGLE.nota)} ★★★★★`} desenho="estrela" />

        <h2>A Lotus</h2>
        <a href="/" className={s.site}>
          <img {...imagemOtimizada('/gran-ville-santo-angelo/a025.jpg', [640, 1080])} sizes="(max-width: 480px) 100vw, 436px" loading="lazy" alt="Casa com piscina em condomínio fechado" />
          <span className={s.legenda}>
            <span>
              <small>Site oficial</small> Conheça a Lotus Brokers
            </span>
            <Seta />
          </span>
        </a>
        <Linha href="/lotus-sobre" titulo="Sobre a Lotus" nota="quem somos" />
        <Linha href="/lotus-blog" titulo="Blog Lotus" nota="notícias da cidade" />
        <Linha href="/lotus-recrutamento" titulo="Seja corretor Lotus" nota="faça parte" />

        <h2>Siga a Lotus</h2>
        <div className={s.siga}>
          <Rede href={INSTAGRAM} nome="Instagram" desenho="instagram" tamanho={18} />
          <Rede href={TIKTOK} nome="TikTok" desenho="tiktok" tamanho={16} />
          <Rede href={LINKEDIN} nome="LinkedIn" desenho="linkedin" tamanho={17} />
          <Rede href={YOUTUBE} nome="YouTube" desenho="youtube" tamanho={19} />
        </div>

        <p className={s.legal}>
          © {SITE.ano} {SITE.nome} · {SITE.creciPj}
          <br />
          {SITE.logradouro} · {SITE.bairro} · Jundiaí/SP
        </p>
      </div>
    </main>
  );
}
