'use client';

/**
 * As quatro plantas do Auten: escolher a planta muda a metragem, os números e os
 * pontos; tocar num ambiente mostra a perspectiva dele; "Quero esta planta" abre
 * o pedido ali mesmo, com a escolha preenchida.
 *
 * Os textos e as medidas são os da própria página. As fotos são as perspectivas
 * dos interiores, sem dizer de qual planta são: a janela avisa que ilustram.
 */

import { useState } from 'react';
import Pedido, { type Empreendimento } from './Pedido';
import PlantaViva, { type Ambiente, type Planta } from './PlantaViva';
import s from './AutenPlantas.module.css';

type Tipo = {
  aba: string;
  metragem: string;
  kicker: string;
  area: string;
  torre: string;
  specs: { l: string; v: string }[];
  feats: string[];
  planta: Planta;
  ambientes: Ambiente[];
};

const MIDIA = '/auten-jundiai/midia/';
const LIVING = { foto: `${MIDIA}6c6573c2faeb8e00.webp`, alt: 'Living ampliado e integrado de apartamento do Auten Jundiaí' };
const COZINHA = { foto: `${MIDIA}f81e5dab3717cb3f.webp`, alt: 'Cozinha de apartamento do Auten Jundiaí' };
const SUITE = { foto: `${MIDIA}7d7c11da272d153d.webp`, alt: 'Suíte master com closet do Auten Jundiaí' };
const VARANDA = { foto: `${MIDIA}f8c9e86834382e21.webp`, alt: 'Varanda gourmet com churrasqueira do Auten Jundiaí' };

/* Tipologias (dados reais do manual). */
const TIPOS: Tipo[] = [
  {
    aba: '3 suítes',
    metragem: '128 m²',
    kicker: 'Torre 02 · final 3 e 4',
    area: '128,51 m²',
    torre: '24 unidades · 2 opções de planta',
    specs: [
      { l: 'Suítes', v: '3' },
      { l: 'Vagas', v: '3' },
      { l: 'Sala estar/jantar', v: '22 m²' },
      { l: 'Varanda gourmet', v: '12 m²' },
    ],
    feats: [
      'Opção inicial do empreendimento',
      'Suíte master com closet e banheiro com duas cubas',
      'Opção 2: 2 suítes, suíte master com closet amplo e banheiros Sr. e Sra., sala ampliada',
      'Bike box exclusivo por unidade',
    ],
    planta: {
      src: `${MIDIA}2cf71c2bfc532fe6.webp`,
      largura: 1300,
      altura: 1052,
      alt: 'Planta da residência suspensa de 128,51 m² com 3 suítes',
      legenda: 'Planta ilustrativa · 128,51 m² · Opção 1',
    },
    ambientes: [
      { nome: 'Living', x: 60.4, y: 47.5, texto: 'Estar e jantar somam 22 m², integrados e com luz natural.', ...LIVING },
      { nome: 'Varanda gourmet', x: 60, y: 77.5, texto: '12 m², com churrasqueira a carvão e bancada de apoio.', ...VARANDA },
      { nome: 'Cozinha', x: 71, y: 57.5, texto: 'Infraestrutura para lava-louças e ar-condicionado.', ...COZINHA },
      { nome: 'Suíte master', x: 30.4, y: 79.5, texto: 'Closet e banheiro com duas cubas.', ...SUITE },
    ],
  },
  {
    aba: '3 suítes',
    metragem: '131 m²',
    kicker: 'Torre 02 · final 1 e 2',
    area: '131,14 m²',
    torre: '24 unidades · 2 opções de planta',
    specs: [
      { l: 'Suítes', v: '3' },
      { l: 'Vagas', v: '3' },
      { l: 'Sala estar/jantar', v: '22 m²' },
      { l: 'Varanda gourmet', v: '12 m²' },
    ],
    feats: [
      'Opção com maior espaço interno',
      'Suíte master com closet e banheiro com duas cubas',
      'Opção 2: 2 suítes, suíte master ampliada com banheiros Sr. e Sra. e sala ampliada com varanda integrada',
      'Bike box exclusivo por unidade',
    ],
    planta: {
      src: `${MIDIA}51ff2ca267f4016f.webp`,
      largura: 1300,
      altura: 902,
      alt: 'Planta da residência suspensa de 131,14 m² com 3 suítes e varanda integrada',
      legenda: 'Planta ilustrativa · 131,14 m² · sala ampliada com varanda integrada',
    },
    ambientes: [
      { nome: 'Living', x: 59.8, y: 44.5, texto: 'Estar e jantar somam 22 m², integrados e com luz natural.', ...LIVING },
      { nome: 'Varanda gourmet', x: 60, y: 23, texto: '12 m², com churrasqueira a carvão e bancada de apoio.', ...VARANDA },
      { nome: 'Cozinha', x: 72.4, y: 59, texto: 'Infraestrutura para lava-louças e ar-condicionado.', ...COZINHA },
      { nome: 'Suíte master', x: 29.6, y: 21.5, texto: 'Closet e banheiro com duas cubas.', ...SUITE },
    ],
  },
  {
    aba: '4 suítes',
    metragem: '188 m²',
    kicker: 'Torre 01 · elevador privativo',
    area: '188,62 m²',
    torre: '24 unidades · 2 opções de planta',
    specs: [
      { l: 'Suítes', v: '4' },
      { l: 'Vagas', v: '4' },
      { l: 'Sala estar/jantar', v: '28 m²' },
      { l: 'Varanda gourmet', v: '20 m²' },
    ],
    feats: [
      'Elevador privativo',
      'Sala multiuso na cozinha (despensa ou adega) de 4,20 m²',
      'Suíte master com closet mais amplo e banheiro com duas cubas',
      'Opção 2: 3 suítes, suíte master com banheiro ampliado, sala ampliada e sugestão de adega',
    ],
    planta: {
      src: `${MIDIA}e47fccc74c5fe63f.webp`,
      largura: 1300,
      altura: 773,
      alt: 'Planta da residência suspensa de 188,62 m² com 4 suítes e elevador privativo',
      legenda: 'Planta ilustrativa · 188,62 m² · 4 suítes com elevador privativo',
    },
    ambientes: [
      { nome: 'Living', x: 53.5, y: 69.5, texto: 'Estar e jantar somam 28 m², integrados e com luz natural.', ...LIVING },
      { nome: 'Varanda gourmet', x: 67.1, y: 81.9, texto: '20 m², com churrasqueira a carvão e bancada de apoio.', ...VARANDA },
      { nome: 'Cozinha', x: 74.4, y: 68.5, texto: 'Sala multiuso ao lado, para despensa ou adega, de 4,20 m².', ...COZINHA },
      { nome: 'Suíte master', x: 17.6, y: 68, texto: 'Closet mais amplo e banheiro com duas cubas.', ...SUITE },
    ],
  },
  {
    aba: 'Penthouse',
    metragem: '264 m²',
    kicker: 'Torre 02 · cobertura',
    area: '264,54 m²',
    torre: 'Apenas 02 unidades · penthouse',
    specs: [
      { l: 'Suítes', v: '3' },
      { l: 'Vagas', v: '3' },
      { l: 'Terraço', v: '116 m²' },
      { l: 'Elevador', v: 'privativo' },
    ],
    feats: [
      'Cobertura com terraço de 116 m²',
      'Piscina privativa (2,90 × 4,00 × 0,85 m), churrasqueira e lavabo externo',
      'Suíte master com closet e banheiro com duas cubas',
      'Apenas 02 unidades em todo o empreendimento',
    ],
    planta: {
      src: `${MIDIA}858754b9a737edaf.webp`,
      largura: 1300,
      altura: 957,
      alt: 'Planta da penthouse de 264,54 m² com terraço e piscina privativa',
      legenda: 'Planta ilustrativa · 264,54 m² · penthouse com terraço e piscina privativa',
    },
    ambientes: [
      { nome: 'Living', x: 34.6, y: 51.5, texto: 'Ambientes integrados, com luz natural.', ...LIVING },
      { nome: 'Piscina privativa', x: 71.4, y: 41, texto: '2,90 × 4,00 × 0,85 m, num terraço de 116 m² com churrasqueira e lavabo externo.' },
      { nome: 'Cozinha', x: 41, y: 65.5, texto: 'Infraestrutura para lava-louças e ar-condicionado.', ...COZINHA },
      { nome: 'Suíte master', x: 21.4, y: 28.5, texto: 'Closet e banheiro com duas cubas.', ...SUITE },
    ],
  },
];

const descricao = (t: Tipo) => (t.aba === 'Penthouse' ? `${t.area}, penthouse` : `${t.area}, ${t.aba}`);

export default function AutenPlantas({ empreendimento }: { empreendimento: Empreendimento }) {
  const [indice, setIndice] = useState(0);
  const [pedindo, setPedindo] = useState(false);
  const tipo = TIPOS[indice];

  return (
    <>
      <div className="tipo-tabs" role="group" aria-label="Escolha a planta" data-surge="">
        {TIPOS.map((t, i) => (
          <button
            key={t.area}
            type="button"
            className={`tipo-tab ${i === indice ? 'active' : ''}`}
            aria-pressed={i === indice}
            onClick={() => setIndice(i)}
          >
            {t.aba}
            <span className="m2">{t.metragem}</span>
          </button>
        ))}
      </div>

      <div className={s.planta} data-surge="">
        <PlantaViva key={tipo.area} planta={tipo.planta} ambientes={tipo.ambientes} rotuloDaLista="Ambientes da planta" />
      </div>

      <div className={`tipo-info ${s.ficha}`}>
        <div key={tipo.area} className={s.escolha}>
          <div className="kicker">{tipo.kicker}</div>
          <h3>{tipo.area}</h3>
          <div className="torre">{tipo.torre}</div>
          <button type="button" className="btn btn-wpp" aria-expanded={pedindo} onClick={() => setPedindo(true)}>
            Quero esta planta
          </button>
        </div>
        <div className="spec">
          {tipo.specs.map((x) => (
            <div key={x.l}>
              <div className="sl">{x.l}</div>
              <div className="sv">{x.v}</div>
            </div>
          ))}
        </div>
        <ul className="tipo-feats">
          {tipo.feats.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {pedindo && (
          <div className={s.pedido}>
            <h4>Planta de {descricao(tipo)}</h4>
            <p>Deixe seu contato e receba esta planta, os valores e as condições no WhatsApp.</p>
            <Pedido
              id="planta"
              empreendimento={empreendimento}
              botao="Receber esta planta"
              pedido={`a planta de ${descricao(tipo)}`}
              focarNoNome
            />
          </div>
        )}
      </div>
    </>
  );
}
