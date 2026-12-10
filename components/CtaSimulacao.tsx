'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';

/**
 * Botão único de simulação das landings: "Faça uma simulação sem custos".
 *
 * Substitui os simuladores próprios de cada empreendimento. O caso que motivou
 * a troca foi o Allegrato, que trazia um cálculo de parcela na página: slider
 * de valor, Tabela Price a 8,16% a.a., 80% financiado em 360 meses. O número
 * saía preciso na tela e desatualizado na vida real — juros mudam, FGTS e
 * subsídio não entravam na conta, e nada disso sobrevive à análise de crédito.
 * Um valor errado na tela vira expectativa quebrada no atendimento.
 *
 * No lugar, o botão abria a LIA, para a simulação ser feita com os dados da
 * pessoa. Desde 09/12/2026 o site tem um simulador próprio numa página só, com
 * a fonte e a data de cada regra à vista e o aviso de que a conta é uma prévia.
 * Desde 10/12/2026, a pedido da Lotus, o botão leva a ele, como os da página
 * do imóvel, e a LIA não abre mais daqui.
 *
 * Componente compartilhado de propósito: enquanto cada landing tinha o seu, o
 * site acumulou doze variações de texto para a mesma ação ("Quero a simulação
 * oficial", "Quero simular meu financiamento", "Faça uma simulação de
 * financiamento pelo programa..."). Aqui é um rótulo só, num arquivo só.
 */

/** A mesma página dos botões da página do imóvel. */
const SIMULADOR = '/lotus-simuladores/simulador-de-financiamento';

const base: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  fontFamily: "'Hanken Grotesk',system-ui,sans-serif",
  fontSize: 15,
  fontWeight: 600,
  lineHeight: 1,
  padding: '15px 26px',
  borderRadius: 40,
  textDecoration: 'none',
  transition: 'background .2s, transform .2s',
};

export default function CtaSimulacao({
  /** Cor do botão. O padrão é o dourado da Lotus; landings de paleta muito
   *  distinta podem passar a sua sem precisar de outro componente. */
  cor = '#b18a4a',
  corHover = '#cdab6e',
  corTexto = '#15241c',
  /** Alinhamento do bloco, para encaixar em seções centralizadas. */
  style,
}: {
  cor?: string;
  corHover?: string;
  corTexto?: string;
  style?: CSSProperties;
}) {
  const [hover, setHover] = useState(false);

  return (
    <div data-cta-simulacao="" style={style}>
      <Link
        href={SIMULADOR}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          ...base,
          background: hover ? corHover : cor,
          color: corTexto,
          transform: hover ? 'translateY(-1px)' : 'none',
        }}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M8 6h8M8 10h8M8 14h4" />
        </svg>
        Faça uma simulação sem custos
      </Link>
    </div>
  );
}
