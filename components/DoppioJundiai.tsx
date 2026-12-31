'use client';

/**
 * Doppio Jundiaí — porte de "Doppio Jundiai - standalone.html" para React. CSS em
 * app/doppio-jundiai/doppio-jundiai.css, assets em public/doppio-jundiai.
 *
 * As cenas de movimento ficam em components/cenas:
 *  - DoppioSubida: a abertura, que sobe da rua até as coberturas;
 *  - DoppioLazer: a faixa dos ambientes e a galeria;
 *  - DoppioPlantas: as metragens, com as opções de planta uma sobre a outra.
 *
 * Todo botão de "quero" leva junto o que a pessoa estava vendo: o formulário do
 * fim mostra o pedido e ele vai para o CRM e para o WhatsApp.
 */

import React, { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { parseStyle, waHref } from '@/lib/dc-runtime';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { contarAoRolar, menosMovimento, revelarAoRolar } from '@/lib/movimento';
import { SITE } from '@/lib/site';
import DoppioLazer from './cenas/DoppioLazer';
import DoppioPlantas, { PRIMEIRA_ESCOLHA } from './cenas/DoppioPlantas';
import DoppioSubida, { subirAoConceito } from './cenas/DoppioSubida';
import Pedido, { WHATSAPP, type Empreendimento } from './cenas/Pedido';
import './cenas/fontes-de-espera.css';
import './cenas/surgir.css';
import TourVirtual from './TourVirtual';

const DOPPIO: Empreendimento = { nome: 'Doppio Jundiaí', slug: 'doppio-jundiai', realizadora: 'REM', emailOpcional: true };

const waMain = waHref(
  WHATSAPP,
  'Olá! Tenho interesse no Doppio Jundiaí e gostaria de receber mais informações.',
);

const NUMEROS = [
  { numero: '5,60', depois: ' m', texto: 'Pé-direito duplo no living' },
  { antes: '+', numero: '20', texto: 'Opções de lazer e bem-estar' },
  { antes: '+', numero: '1.700', depois: ' m²', texto: 'De área de lazer' },
  { numero: '25', texto: 'Pavimentos · torre única' },
  { numero: '106', texto: 'Unidades exclusivas' },
  { numero: '3.385', depois: ' m²', texto: 'De terreno' },
];

const DISTANCIAS = [
  { lugar: 'Rodovia Anhanguera', distancia: '800 m', km: 0.8, tempo: '1 min' },
  { lugar: 'Avenida 9 de Julho', distancia: '1,5 km', km: 1.5, tempo: '3 min' },
  { lugar: 'Tênis Clube Jundiaí', distancia: '1,5 km', km: 1.5, tempo: '4 min' },
  { lugar: 'Dom Olívio Supermercado', distancia: '1,6 km', km: 1.6, tempo: '5 min' },
  { lugar: 'Jundiaí Shopping', distancia: '2,9 km', km: 2.9, tempo: '5 min' },
  { lugar: 'Parque da Cidade', distancia: '8,5 km', km: 8.5, tempo: '10 min' },
];

const INTERESSES = [
  'Apartamento, 156 a 210 m²',
  'Garden, 186 a 244 m²',
  'Cobertura, 307 a 442 m²',
  'Todas as opções',
];

/** Rola até uma parte da página. O Conceito não é seção: é uma das paradas da subida. */
function rolarAte(id: string) {
  if (id === 'conceito') return subirAoConceito();
  document.getElementById(id)?.scrollIntoView({ behavior: menosMovimento() ? 'instant' : 'smooth' });
}

export default function DoppioJundiai({ outrosLancamentos }: { outrosLancamentos?: ReactNode } = {}) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [escolha, setEscolha] = useState(PRIMEIRA_ESCOLHA);
  const [pedido, setPedido] = useState<string>();

  useEffect(() => {
    const raiz = document.getElementById('doppio-lp');
    const cabecalho = document.getElementById('lp-header');
    if (!raiz || !cabecalho) return;
    const aoRolar = () => cabecalho.classList.toggle('scrolled', window.scrollY > 40);
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    const desligar = [revelarAoRolar(raiz), contarAoRolar(raiz)];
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
      document.getElementById('contato-nome')?.focus({ preventScroll: true });
    }
  };

  return (
    <>
      <div id="doppio-lp" className="lp" onClick={aoClicar}>
        <header id="lp-header">
          <div style={parseStyle('display:flex;align-items:center;justify-content:space-between;gap:20px')} className="container">
            <a style={parseStyle('display:flex;align-items:center')} href="#topo">
              <img style={parseStyle('height:34px;width:auto')} src="/doppio-jundiai/a005.png" alt="Doppio Jundiaí" />
            </a>
            <nav className="desk-nav">
              <a className="navlink" href="#conceito">
                Conceito
              </a>
              <a className="navlink" href="#diferenciais">
                Diferenciais
              </a>
              <a className="navlink" href="#lazer">
                Lazer
              </a>
              <a className="navlink" href="#plantas">
                Plantas
              </a>
              {/* Sem "Tour virtual" aqui: a caixa do topo para em 1180px e, com mais um
                  item, "Tour virtual" e "Quero conhecer" quebravam em duas linhas em
                  todas as larguras de computador. Ele fica no menu do celular e no rodapé. */}
              <a className="navlink" href="#localizacao">
                Localização
              </a>
              <a style={parseStyle('padding:13px 26px')} className="btn-gold" href="#contato">
                Quero conhecer
              </a>
            </nav>
            <button style={parseStyle('width:46px;height:46px;border:1px solid rgba(231,205,156,.4);border-radius:50%;background:transparent;cursor:pointer;place-items:center;gap:5px;flex-direction:column')} className="hamb" onClick={() => setMenuAberto(true)} aria-expanded={menuAberto} aria-label="Menu">
              <span style={parseStyle('width:18px;height:1.5px;background:#e7cd9c;display:block')}>
              </span>
              <span style={parseStyle('width:18px;height:1.5px;background:#e7cd9c;display:block')}>
              </span>
            </button>
          </div>
        </header>
        {menuAberto && (<>
          <div style={parseStyle('position:fixed;inset:0;z-index:65;background:rgba(18,11,6,.97);backdrop-filter:blur(16px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px')}>
            <button style={parseStyle('position:absolute;top:26px;right:26px;width:46px;height:46px;border:1px solid rgba(231,205,156,.4);border-radius:50%;background:transparent;color:#e7cd9c;font-size:24px;cursor:pointer')} onClick={() => setMenuAberto(false)} aria-label="Fechar">
              ×
            </button>
            <a style={parseStyle('font-size:18px')} className="navlink" href="#conceito">
              Conceito
            </a>
            <a style={parseStyle('font-size:18px')} className="navlink" href="#diferenciais">
              Diferenciais
            </a>
            <a style={parseStyle('font-size:18px')} className="navlink" href="#lazer">
              Lazer
            </a>
            <a style={parseStyle('font-size:18px')} className="navlink" href="#plantas">
              Plantas
            </a>
            <a style={parseStyle('font-size:18px')} className="navlink" href="#tour-virtual">
              Tour virtual
            </a>
            <a style={parseStyle('font-size:18px')} className="navlink" href="#localizacao">
              Localização
            </a>
            <a style={parseStyle('margin-top:14px')} className="btn-gold" href="#contato">
              Falar com consultor
            </a>
          </div>
        </>)}
        <DoppioSubida
          whatsapp={waMain}
          aoPedir={pedir}
          aoVerPlantas={(aba) => {
            setEscolha({ aba, planta: 0 });
            rolarAte('plantas');
          }}
        />
        {/* NÚMEROS */}
        <section style={parseStyle('background:#f3ece0;color:#241a10;padding:0')}>
          <div style={parseStyle('padding:0')} className="container">
            <dl className="statrow">
              {NUMEROS.map(({ antes, numero, depois, texto }) => (
                <div key={texto} data-surge="">
                  <dt>{texto}</dt>
                  <dd>
                    {antes}
                    <span data-conta="">{numero}</span>
                    {depois}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        {/* DIFERENCIAIS */}
        <section style={parseStyle('background:#f3ece0;color:#241a10;padding:clamp(80px,12vh,150px) 0')} id="diferenciais">
          <div className="container">
            <div style={parseStyle('text-align:center;max-width:60ch;margin:0 auto 60px')} data-surge="">
              <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:var(--bronze);margin-bottom:20px")}>
                Diferenciais
              </div>
              <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.9rem,3.6vw,3.2rem);line-height:1.14;margin:0;color:#1f140c")}>
                Cada metro foi pensado para{' '}
                <span style={parseStyle("font-family:'Allura',cursive;font-weight:400;font-size:1.35em;color:var(--bronze);line-height:.7")}>
                  elevar o cotidiano
                </span>
              </h2>
            </div>
            <div className="g3">
              <div style={parseStyle('background:#fff;border:1px solid rgba(40,26,14,.08);border-radius:10px;overflow:hidden;display:flex;flex-direction:column')} data-surge="" className="dif-card">
                <div style={parseStyle('position:relative;height:196px;overflow:hidden')}>
                  <img style={parseStyle('width:100%;height:100%;object-fit:cover')} {...imagemOtimizada('/doppio-jundiai/midia/a1c9609202096602.webp', [640, 1080])} sizes="(max-width: 980px) 100vw, 380px" alt="Acesso e fachada do Doppio Jundiaí, perspectiva preliminar" loading="lazy" />
                  <div style={parseStyle('position:absolute;inset:0;background:linear-gradient(to top,rgba(18,10,5,.9),rgba(18,10,5,.05) 62%)')}>
                  </div>
                  <div style={parseStyle("position:absolute;top:16px;left:16px;width:42px;height:42px;border-radius:50%;background:rgba(243,236,224,.94);display:grid;place-items:center;font-family:'Jost',sans-serif;color:var(--bronze);font-size:14px;letter-spacing:.05em")}>
                    01
                  </div>
                  <div style={parseStyle("position:absolute;left:24px;right:20px;bottom:16px;font-family:'Jost',sans-serif;font-size:1.45rem;font-weight:300;color:#f5ecdd;letter-spacing:.01em")}>
                    Localização & Projeto
                  </div>
                </div>
                <ul style={parseStyle('list-style:none;margin:0;padding:14px 30px 30px;display:flex;flex-direction:column')}>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Localização privilegiada no Campos Elísios
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Vista para a Serra do Japi
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Torre única com mais de 25 andares
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    1º pavimento no 5º andar, a 16 m do nível da rua
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Área de lazer a 12 m do nível da rua
                  </li>
                </ul>
              </div>
              <div style={parseStyle('background:#fff;border:1px solid rgba(40,26,14,.08);border-radius:10px;overflow:hidden;display:flex;flex-direction:column')} data-surge="" className="dif-card">
                <div style={parseStyle('position:relative;height:196px;overflow:hidden')}>
                  <img style={parseStyle('width:100%;height:100%;object-fit:cover')} {...imagemOtimizada('/doppio-jundiai/a011.jpg', [640, 828, 1080])} sizes="(max-width: 980px) 87vw, 400px" alt="Club House com piscina do Doppio Jundiaí, perspectiva preliminar" loading="lazy" />
                  <div style={parseStyle('position:absolute;inset:0;background:linear-gradient(to top,rgba(18,10,5,.9),rgba(18,10,5,.05) 62%)')}>
                  </div>
                  <div style={parseStyle("position:absolute;top:16px;left:16px;width:42px;height:42px;border-radius:50%;background:rgba(243,236,224,.94);display:grid;place-items:center;font-family:'Jost',sans-serif;color:var(--bronze);font-size:14px;letter-spacing:.05em")}>
                    02
                  </div>
                  <div style={parseStyle("position:absolute;left:24px;right:20px;bottom:16px;font-family:'Jost',sans-serif;font-size:1.45rem;font-weight:300;color:#f5ecdd;letter-spacing:.01em")}>
                    Áreas Comuns
                  </div>
                </div>
                <ul style={parseStyle('list-style:none;margin:0;padding:14px 30px 30px;display:flex;flex-direction:column')}>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    +20 opções de lazer com +1.700 m²
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Fitness com equipamentos TechnoGym
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Club House com churrasqueira e piscina
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Gerador para áreas comuns e elevadores de serviço
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Controle de acesso com clausura e guarita antivandalismo
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Entregues equipadas e decoradas
                  </li>
                </ul>
              </div>
              <div style={parseStyle('background:#fff;border:1px solid rgba(40,26,14,.08);border-radius:10px;overflow:hidden;display:flex;flex-direction:column')} data-surge="" className="dif-card">
                <div style={parseStyle('position:relative;height:196px;overflow:hidden')}>
                  <img style={parseStyle('width:100%;height:100%;object-fit:cover')} {...imagemOtimizada('/doppio-jundiai/midia/6748d6a3499b65cd.webp', [640, 828, 1080])} sizes="(max-width: 980px) 87vw, 380px" alt="Living com pé-direito duplo de 5,60 m, perspectiva preliminar" loading="lazy" />
                  <div style={parseStyle('position:absolute;inset:0;background:linear-gradient(to top,rgba(18,10,5,.9),rgba(18,10,5,.05) 62%)')}>
                  </div>
                  <div style={parseStyle("position:absolute;top:16px;left:16px;width:42px;height:42px;border-radius:50%;background:rgba(243,236,224,.94);display:grid;place-items:center;font-family:'Jost',sans-serif;color:var(--bronze);font-size:14px;letter-spacing:.05em")}>
                    03
                  </div>
                  <div style={parseStyle("position:absolute;left:24px;right:20px;bottom:16px;font-family:'Jost',sans-serif;font-size:1.45rem;font-weight:300;color:#f5ecdd;letter-spacing:.01em")}>
                    Apartamentos
                  </div>
                </div>
                <ul style={parseStyle('list-style:none;margin:0;padding:14px 30px 30px;display:flex;flex-direction:column')}>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Living com pé-direito duplo de 5,60 m
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Hall social privativo
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    3 e 4 suítes · 3 a 5 vagas demarcadas
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Depósitos privativos para todas as unidades
                  </li>
                  <li style={parseStyle('display:flex;gap:13px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a2a1a;padding:13px 0;border-bottom:1px solid rgba(40,26,14,.07)')}>
                    <span style={parseStyle('flex:none;width:19px;height:19px;border-radius:50%;background:rgba(200,156,96,.16);color:var(--bronze);display:grid;place-items:center;font-size:10px;margin-top:1px')}>
                      ✓
                    </span>
                    Infra. para ar-condicionado, automação de persianas e churrasqueira a gás
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>
        {/* LAZER */}
        <section style={parseStyle('background:#18100a;padding:clamp(80px,12vh,140px) 0 clamp(70px,9vh,110px)')} id="lazer">
          <div className="container">
            <div style={parseStyle('max-width:62ch;margin-bottom:18px')} data-surge="">
              <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:#caa067;margin-bottom:22px")}>
                Lazer & Bem-estar
              </div>
              <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.9rem,3.6vw,3.2rem);line-height:1.12;margin:0;color:#f3ece0")}>
                Mais de 20 experiências, a 12 metros do chão
              </h2>
              <p style={parseStyle('margin:24px 0 0;font-size:1.05rem;font-weight:300;line-height:1.8;color:rgba(240,230,214,.7);max-width:58ch')}>
                Um refúgio urbano de mais de 1.700 m² no 4º pavimento: piscina, spa, fitness, club house e ambientes assinados, para viver o extraordinário todos os dias.
              </p>
            </div>
          </div>
          <DoppioLazer />
          <p className="aviso-de-imagem">
            Perspectivas artísticas preliminares · imagens meramente ilustrativas
          </p>
        </section>
        {/* PLANTAS */}
        <section style={parseStyle('background:#f3ece0;color:#241a10;padding:clamp(80px,12vh,150px) 0')} id="plantas">
          <div className="container">
            <div style={parseStyle('margin-bottom:46px')} data-surge="">
              <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:var(--bronze);margin-bottom:20px")}>
                Plantas & Tipologias
              </div>
              <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.9rem,3.6vw,3.2rem);line-height:1.12;margin:0;color:#1f140c")}>
                De 156 m² ao topo: 442 m²
              </h2>
            </div>
            <DoppioPlantas escolha={escolha} aoEscolher={setEscolha} empreendimento={DOPPIO} />
            <div style={parseStyle("text-align:right;margin-top:16px;font-family:'Jost',sans-serif;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:rgba(40,26,14,.74)")} data-surge="">
              Plantas ilustrativas · metragem com depósito privado · sujeita a alteração
            </div>
          </div>
        </section>
        {/* TOUR VIRTUAL: a apresentação interativa do Doppio, em doppio.zamitt.com
            (pedido da Lotus em 17/11/2026). Só carrega quando a pessoa clica: ver
            components/TourVirtual. O texto cita só o que o tour tem no menu dele. */}
        <section style={parseStyle('background:#140c06;padding:clamp(80px,12vh,150px) 0')} id="tour-virtual">
          <div className="container">
            <div style={parseStyle('margin-bottom:34px;max-width:720px')} data-surge="">
              <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:#c9a36a;margin-bottom:20px")}>
                Tour virtual
              </div>
              <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.9rem,3.6vw,3.2rem);line-height:1.12;margin:0 0 18px;color:#f3ece0")}>
                Percorra o Doppio de onde estiver
              </h2>
              <p style={parseStyle("font-family:'Jost',sans-serif;font-weight:300;font-size:16px;line-height:1.7;margin:0;color:rgba(243,236,224,.72)")}>
                A apresentação interativa reúne a experiência 360°, a vista de cada andar, a insolação, a galeria e as plantas do Doppio.
              </p>
            </div>
            <TourVirtual
              src="https://doppio.zamitt.com/"
              titulo="Tour virtual do Doppio Jundiaí"
              capa="/doppio-jundiai/midia/a1c9609202096602.webp"
              capaAlt="Acesso e fachada do Doppio Jundiaí, perspectiva preliminar"
            />
          </div>
        </section>
        {/* LOCALIZAÇÃO */}
        <section style={parseStyle('background:#18100a;padding:clamp(80px,12vh,150px) 0;position:relative')} id="localizacao">
          <div className="container">
            <div className="loc-grid">
              <div data-surge="">
                <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:#caa067;margin-bottom:22px")}>
                  Localização
                </div>
                <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.9rem,3.6vw,3.2rem);line-height:1.12;margin:0;color:#f3ece0")}>
                  Entre o design e a natureza da{' '}
                  <span style={parseStyle("font-family:'Allura',cursive;font-weight:400;font-size:1.3em;background:linear-gradient(110deg,#d9b277,#f3e2bb);-webkit-background-clip:text;background-clip:text;color:transparent;line-height:.7")}>
                    Serra do Japi
                  </span>
                </h2>
                <p style={parseStyle('margin:24px 0 30px;font-size:1.04rem;font-weight:300;line-height:1.8;color:rgba(240,230,214,.72);max-width:48ch')}>
                  Av. Luiz Gonzaga Martins Guimarães, 725, Campos Elísios, Jundiaí/SP. Acesso fácil a rodovias, clubes e gastronomia.
                </p>
                <ul className="prox-list" data-surge="">
                  {DISTANCIAS.map(({ lugar, distancia, km, tempo }) => (
                    <li key={lugar} style={{ '--km': km } as CSSProperties}>
                      <b>{distancia}</b>
                      <span>{lugar}</span>
                      <small>{tempo}</small>
                    </li>
                  ))}
                </ul>
                <p className="fonte">*Distâncias estimadas pelo Google Maps.</p>
              </div>
              <div style={parseStyle('display:flex;flex-direction:column;gap:16px')} data-surge="">
                <a style={parseStyle('position:relative;overflow:hidden;border-radius:6px;flex:1;min-height:320px;display:block;text-decoration:none;border:1px solid rgba(231,205,156,.18)')} href="https://www.google.com/maps?q=Av.+Luiz+Gonzaga+Martins+Guimaraes,+725,+Jundiai+SP" target="_blank" rel="noopener">
                  <img style={parseStyle('width:100%;height:100%;min-height:320px;object-fit:cover')} {...imagemOtimizada('/doppio-jundiai/a010.jpg', [640, 1080])} sizes="(max-width: 980px) 100vw, 600px" alt="Vista aérea de Jundiaí com a Serra do Japi ao fundo e a localização do Doppio em Campos Elísios" loading="lazy" />
                  <div style={parseStyle('position:absolute;inset:0;background:linear-gradient(to top,rgba(20,12,6,.92),rgba(20,12,6,.76) 28%,rgba(20,12,6,.04) 60%)')}>
                  </div>
                  <div style={parseStyle('position:absolute;left:55%;top:45%;filter:drop-shadow(0 8px 16px rgba(0,0,0,.5))')} className="map-pin">
                    <span style={parseStyle('display:grid;place-items:center;width:42px;height:42px;border-radius:50% 50% 50% 0;background:linear-gradient(135deg,#caa067,#ecd4a4);transform:rotate(-45deg)')}>
                      <span style={parseStyle('width:12px;height:12px;border-radius:50%;background:#1a0f06;transform:rotate(45deg)')}>
                      </span>
                    </span>
                  </div>
                  <div style={parseStyle('position:absolute;left:22px;right:22px;bottom:20px;display:flex;align-items:flex-end;justify-content:space-between;gap:16px')}>
                    <div>
                      <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.18em;font-size:10.5px;color:#e7cd9c;margin-bottom:6px")}>
                        Jardim Campos Elísios · Jundiaí/SP
                      </div>
                      <div style={parseStyle("font-family:'Jost',sans-serif;font-weight:300;font-size:1.02rem;color:#f5ecdd;line-height:1.3")}>
                        Av. Luiz Gonzaga Martins Guimarães, 725
                      </div>
                    </div>
                    <span style={parseStyle("flex:none;font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.12em;font-size:10.5px;color:#1a0f06;background:linear-gradient(120deg,#caa067,#ecd4a4);padding:11px 17px;border-radius:30px;white-space:nowrap")}>
                      Abrir mapa →
                    </span>
                  </div>
                </a>
                <div style={parseStyle('position:relative;overflow:hidden;border-radius:6px;border:1px solid rgba(231,205,156,.18);background:#0f0904')}>
                  <iframe style={parseStyle('width:100%;height:250px;border:0;display:block')} title="Mapa, Doppio Jundiaí, Av. Luiz Gonzaga Martins Guimarães 725" src="https://www.openstreetmap.org/export/embed.html?bbox=-46.9255,-23.1955,-46.8855,-23.1695&layer=mapnik&marker=-23.1825203,-46.9055259" loading="lazy">
                  </iframe>
                  <a style={parseStyle("position:absolute;right:14px;bottom:14px;font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.12em;font-size:10.5px;color:#1a0f06;background:linear-gradient(120deg,#caa067,#ecd4a4);padding:11px 17px;border-radius:30px;text-decoration:none;box-shadow:0 8px 22px -8px rgba(0,0,0,.6)")} href="https://www.google.com/maps/search/?api=1&query=-23.1825203,-46.9055259" target="_blank" rel="noopener">
                    Abrir no Google Maps →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* ARQUITETURA */}
        <section style={parseStyle('background:#f3ece0;color:#241a10;padding:clamp(80px,12vh,150px) 0')}>
          <div className="container">
            <div className="g2">
              <div style={parseStyle('overflow:hidden;border-radius:4px;box-shadow:0 40px 90px -45px rgba(0,0,0,.6)')} data-surge="">
                <img style={parseStyle('width:100%;height:clamp(380px,56vh,560px);object-fit:cover')} {...imagemOtimizada('/doppio-jundiai/midia/a1c9609202096602.webp', [640, 1080])} sizes="(max-width: 980px) 100vw, 560px" alt="Porte cochère do Doppio Jundiaí, perspectiva artística preliminar" loading="lazy" />
              </div>
              <div data-surge="">
                <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:var(--bronze);margin-bottom:24px")}>
                  Assinaturas
                </div>
                <p style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.4rem,2.4vw,2rem);line-height:1.4;color:#1f140c;margin:0 0 26px")}>
                  "Nos traços da fachada, a intenção foi dissolver limites, aproximar o interior do exterior e fazer a arquitetura respirar junto com quem a habita."
                </p>
                <div style={parseStyle('font-size:14px;color:var(--bronze);letter-spacing:.04em;margin-bottom:40px')}>
                  Nivaldo Callegari · Arquiteto e Urbanista
                </div>
                <div className="bgrid">
                  <div style={parseStyle('border-top:1px solid rgba(40,26,14,.14);padding-top:16px')}>
                    <div style={parseStyle("font-family:'Jost',sans-serif;letter-spacing:.14em;text-transform:uppercase;font-size:10.5px;color:var(--bronze);margin-bottom:6px")}>
                      Arquitetura
                    </div>
                    <div style={parseStyle('font-size:15px;color:#1f140c')}>
                      Pass Arquitetura · Nivaldo Callegari
                    </div>
                  </div>
                  <div style={parseStyle('border-top:1px solid rgba(40,26,14,.14);padding-top:16px')}>
                    <div style={parseStyle("font-family:'Jost',sans-serif;letter-spacing:.14em;text-transform:uppercase;font-size:10.5px;color:var(--bronze);margin-bottom:6px")}>
                      Paisagismo
                    </div>
                    <div style={parseStyle('font-size:15px;color:#1f140c')}>
                      Martha Gavião
                    </div>
                  </div>
                  <div style={parseStyle('border-top:1px solid rgba(40,26,14,.14);padding-top:16px')}>
                    <div style={parseStyle("font-family:'Jost',sans-serif;letter-spacing:.14em;text-transform:uppercase;font-size:10.5px;color:var(--bronze);margin-bottom:6px")}>
                      Interiores
                    </div>
                    <div style={parseStyle('font-size:15px;color:#1f140c')}>
                      Barbara & Purchio · Cristina Barbara
                    </div>
                  </div>
                  <div style={parseStyle('border-top:1px solid rgba(40,26,14,.14);padding-top:16px')}>
                    <div style={parseStyle("font-family:'Jost',sans-serif;letter-spacing:.14em;text-transform:uppercase;font-size:10.5px;color:var(--bronze);margin-bottom:6px")}>
                      Decorado
                    </div>
                    <div style={parseStyle('font-size:15px;color:#1f140c')}>
                      Andra Callegari
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* CONSTRUTORAS */}
        <section style={parseStyle('background:#18100a;padding:clamp(80px,12vh,140px) 0')}>
          <div className="container">
            <div style={parseStyle('text-align:center;margin-bottom:54px')} data-surge="">
              <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:#caa067;margin-bottom:20px")}>
                Realização
              </div>
              <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.7rem,3.2vw,2.8rem);line-height:1.14;margin:0;color:#f3ece0")}>
                Tradição que constrói confiança
              </h2>
            </div>
            <div style={parseStyle('gap:24px;align-items:stretch')} className="g2">
              <div style={parseStyle('background:linear-gradient(160deg,#221610,#1a110a);border:1px solid rgba(231,205,156,.16);border-radius:8px;padding:44px 40px')} data-surge="">
                <div style={parseStyle("font-family:'Jost',sans-serif;font-weight:500;letter-spacing:.06em;font-size:1.5rem;color:#f3ece0")}>
                  Construtora Marino
                </div>
                <div style={parseStyle('font-size:13.5px;color:#caa067;margin:6px 0 28px;letter-spacing:.05em')}>
                  45 anos no mercado imobiliário
                </div>
                <div style={parseStyle('gap:20px')} className="bgrid">
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      42
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Empreendimentos entregues
                    </div>
                  </div>
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      570 mil m²
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Construídos
                    </div>
                  </div>
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      2.000
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Unidades
                    </div>
                  </div>
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      R$ 500 mi
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Em land bank
                    </div>
                  </div>
                </div>
              </div>
              <div style={parseStyle('background:linear-gradient(160deg,#221610,#1a110a);border:1px solid rgba(231,205,156,.16);border-radius:8px;padding:44px 40px')} data-surge="">
                <div style={parseStyle("font-family:'Jost',sans-serif;font-weight:500;letter-spacing:.06em;font-size:1.5rem;color:#f3ece0")}>
                  REM Construtora
                </div>
                <div style={parseStyle('font-size:13.5px;color:#caa067;margin:6px 0 28px;letter-spacing:.05em')}>
                  Mais de 35 anos · Prêmio Master Imobiliário 2025
                </div>
                <div style={parseStyle('gap:20px')} className="bgrid">
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      56
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Empreendimentos
                    </div>
                  </div>
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      630 mil m²
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Construídos
                    </div>
                  </div>
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      4.000
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Unidades
                    </div>
                  </div>
                  <div>
                    <div style={parseStyle("font-family:'Jost',sans-serif;font-size:1.6rem;color:#e7cd9c;font-weight:400")}>
                      R$ 1 bi
                    </div>
                    <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.55);margin-top:3px')}>
                      Em land bank
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* CONTATO */}
        <section style={parseStyle('position:relative;padding:clamp(80px,12vh,150px) 0;overflow:hidden;background:#140c06')} id="contato">
          <img loading="lazy" style={parseStyle('position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.22')} src="/doppio-jundiai/midia/67b6c228e5207d1b.webp" alt="" aria-hidden="true" />
          <div style={parseStyle('position:absolute;inset:0;background:linear-gradient(120deg,rgba(20,12,6,.96),rgba(20,12,6,.78))')}>
          </div>
          <div style={parseStyle('position:relative;z-index:2')} className="container">
            <div style={parseStyle('background:rgba(28,18,11,.86);border:1px solid rgba(231,205,156,.2);border-radius:12px;overflow:hidden')} className="fgrid">
              <div style={parseStyle('padding:clamp(38px,5vw,60px)')}>
                <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.34em;font-size:12px;color:#caa067;margin-bottom:22px")}>
                  Atendimento exclusivo
                </div>
                <h2 style={parseStyle("font-family:'Jost',sans-serif;font-weight:200;font-size:clamp(1.7rem,3vw,2.6rem);line-height:1.16;margin:0 0 16px;color:#f7efe2")}>
                  Receba o material completo e as condições de lançamento
                </h2>
                <p style={parseStyle('font-size:1.02rem;font-weight:300;line-height:1.75;color:rgba(240,230,214,.7);max-width:42ch;margin:0 0 30px')}>
                  Fale agora com um consultor da Lotus Brokers e seja um dos primeiros a conhecer o Doppio Jundiaí.
                </p>
                <div style={parseStyle('display:flex;align-items:center;gap:14px;padding:18px 0;border-top:1px solid rgba(231,205,156,.16)')}>
                  <span style={parseStyle('width:42px;height:42px;border-radius:50%;border:1px solid rgba(231,205,156,.35);display:grid;place-items:center;color:#e7cd9c')}>
                    ✆
                  </span>
                  <div>
                    <div style={parseStyle('font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,230,214,.5)')}>
                      WhatsApp
                    </div>
                    <a style={parseStyle("font-family:'Jost',sans-serif;font-size:1.2rem;color:#f3ece0;text-decoration:none")} href={waMain} target="_blank" rel="noopener">
                      +55 11 92614-3393
                    </a>
                  </div>
                </div>
              </div>
              <div id="seu-pedido" className="contato-form">
                {pedido && (
                  <p className="seu-pedido">
                    Seu pedido: <strong>{pedido}</strong>
                    <button type="button" onClick={() => setPedido(undefined)}>
                      Trocar
                    </button>
                  </p>
                )}
                <Pedido
                  id="contato"
                  empreendimento={DOPPIO}
                  botao="Receber o material"
                  pedido={pedido}
                  interesses={pedido ? undefined : INTERESSES}
                />
                <p className="atendimento">Atendimento pela Imobiliária Lotus Brokers.</p>
              </div>
            </div>
          </div>
        </section>
        {/* Outros lançamentos: vem pronto da page.tsx (components/OutrosLancamentos). */}
        {outrosLancamentos}

        {/* FOOTER */}
        <footer style={parseStyle('background:#0f0904;padding:clamp(56px,8vh,90px) 0 40px;border-top:1px solid rgba(231,205,156,.12)')}>
          <div className="container">
            <div style={parseStyle('display:flex;flex-wrap:wrap;justify-content:space-between;gap:34px;align-items:flex-start;padding-bottom:40px;border-bottom:1px solid rgba(231,205,156,.1)')}>
              <div style={parseStyle('max-width:300px')}>
                <img loading="lazy" style={parseStyle('height:40px;width:auto;margin-bottom:18px')} src="/doppio-jundiai/a005.png" alt="Doppio Jundiaí" />
                <p style={parseStyle('font-size:13.5px;line-height:1.7;color:rgba(240,230,214,.55);margin:0')}>
                  O ícone de sofisticação no Jardim Campos Elísios. Living com pé-direito duplo de 5,60 m.
                </p>
              </div>
              <div>
                <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.16em;font-size:11px;color:#caa067;margin-bottom:16px")}>
                  Navegação
                </div>
                <div style={parseStyle('display:flex;flex-direction:column;gap:11px')}>
                  <a className="navlink" href="#conceito">
                    Conceito
                  </a>
                  <a className="navlink" href="#diferenciais">
                    Diferenciais
                  </a>
                  <a className="navlink" href="#lazer">
                    Lazer
                  </a>
                  <a className="navlink" href="#plantas">
                    Plantas
                  </a>
                  <a className="navlink" href="#tour-virtual">
                    Tour virtual
                  </a>
                  <a className="navlink" href="#localizacao">
                    Localização
                  </a>
                </div>
              </div>
              <div>
                <div style={parseStyle("font-family:'Jost',sans-serif;text-transform:uppercase;letter-spacing:.16em;font-size:11px;color:#caa067;margin-bottom:16px")}>
                  Atendimento
                </div>
                <div style={parseStyle('font-size:14px;color:rgba(240,230,214,.7);line-height:1.9')}>
                  Imobiliária Lotus Brokers
                  <br />
                  <a style={parseStyle('color:#f3ece0;text-decoration:none')} href={waMain} target="_blank" rel="noopener">
                    +55 11 92614-3393
                  </a>
                  <br />
                  Campos Elísios · Jundiaí/SP
                </div>
                <a style={parseStyle('margin-top:18px;padding:13px 24px')} className="btn-gold" href={waMain} target="_blank" rel="noopener">
                  Falar no WhatsApp
                </a>
              </div>
            </div>
            <p style={parseStyle('font-size:12px;line-height:1.7;color:rgba(240,230,214,.66);margin:26px 0 0;max-width:none')}>
              Incorporação registrada no 1º Oficial de Registro de Imóveis de Jundiaí/SP. MARINO JUNDIAI EMPREENDIMENTO IMOBILIARIO SPE LTDA, CNPJ nº 51.854.681/0001-96. Imagens e perspectivas são meramente ilustrativas, podendo sofrer alteração sem aviso prévio, inclusive quanto à forma, à cor, à textura e ao tamanho. Os acabamentos, a quantidade de móveis, os equipamentos e os utensílios serão entregues conforme o memorial descritivo. O porte da vegetação na entrega do empreendimento será de acordo com o projeto paisagístico e poderá apresentar diferença de tamanho. Comercialização: {SITE.nome} · {SITE.creciPj}. MATERIAL PRELIMINAR, SUJEITO A ALTERAÇÕES. Produzido em 05/2026.
            </p>
            <div style={parseStyle('font-size:12px;color:rgba(240,230,214,.62);margin-top:20px')}>
              © 2026 Doppio Jundiaí · Realização Construtora Marino & REM · Página por Imobiliária Lotus Brokers.
            </div>
          </div>
        </footer>
        <a className="wa-float" href={waMain} target="_blank" rel="noopener" aria-label="Falar no WhatsApp">
          <svg width="30" height="30" viewBox="0 0 32 32" fill="#fff">
            <path d="M16 3C9.4 3 4 8.4 4 15c0 2.1.6 4.1 1.6 5.9L4 29l8.3-1.6c1.7.9 3.6 1.4 5.7 1.4 6.6 0 12-5.4 12-12S22.6 3 16 3zm0 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-4.9 1 1-4.8-.3-.4c-1-1.6-1.5-3.4-1.5-5.3C4.4 9.6 9.6 4.4 16 4.4S27.6 9.6 27.6 16 22.4 24.8 16 24.8zm6.5-7.9c-.4-.2-2.1-1-2.4-1.2-.3-.1-.6-.2-.8.2-.2.4-.9 1.2-1.1 1.4-.2.2-.4.2-.8.1-.4-.2-1.5-.6-2.9-1.8-1.1-1-1.8-2.2-2-2.5-.2-.4 0-.6.2-.7.2-.2.4-.4.5-.6.2-.2.2-.4.4-.6.1-.2 0-.5 0-.7-.1-.2-.8-1.9-1.1-2.6-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.5-.3.4-1.2 1.2-1.2 2.8 0 1.7 1.2 3.3 1.4 3.5.2.2 2.4 3.7 5.9 5.2.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 2.1-.8 2.4-1.7.3-.8.3-1.6.2-1.7-.1-.2-.3-.3-.7-.4z">
            </path>
          </svg>
        </a>
      </div>
    </>
  );
}
