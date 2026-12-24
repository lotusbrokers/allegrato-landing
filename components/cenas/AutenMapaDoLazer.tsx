'use client';

/**
 * A implantação do Auten como mapa do lazer: cada número impresso no desenho que
 * tem perspectiva abre a foto do espaço. As posições são as do próprio desenho.
 */

import PlantaViva, { type Ambiente, type Planta } from './PlantaViva';

const MIDIA = '/auten-jundiai/midia/';

const IMPLANTACAO: Planta = {
  src: `${MIDIA}408e7cb75cb4f6e4.webp`,
  largura: 1600,
  altura: 1020,
  alt: 'Implantação do pavimento térreo do Auten Jundiaí com a localização das 27 áreas comuns',
  legenda: 'Implantação ilustrativa do pavimento térreo. Imagem meramente ilustrativa.',
  recorte: { x: 14.2, y: 28.2, largura: 56, altura: 57.8 },
};

/* Na ordem de um passeio: piscina, quadra, praça e os espaços fechados. */
const ESPACOS: Ambiente[] = [
  { nome: 'Piscina adulto', numero: 12, x: 46.2, y: 37.95, texto: 'Aquecida, com raia de 25 m.', foto: `${MIDIA}c4cb307b88447859.webp`, alt: 'Complexo de piscinas aquecidas do Auten Jundiaí com deck de madeira e paisagismo' },
  { nome: 'Quadra recreativa', numero: 27, x: 63.4, y: 36.85, texto: 'Esporte e lazer ao ar livre.', foto: `${MIDIA}9937fb7f4fc1149f.webp`, alt: 'Quadra recreativa do Auten Jundiaí' },
  { nome: 'Praça central', numero: 16, x: 45.1, y: 60.55, texto: 'Espelho d’água e paisagismo assinado.', foto: `${MIDIA}abd73f6819e11790.webp`, alt: "Praça central com espelho d'água e pergolado" },
  { nome: 'Family Club', numero: 10, x: 21.95, y: 39.2, texto: 'Convívio, lounge e bar.', foto: `${MIDIA}86c72f518816b84d.webp`, alt: 'Family Club do Auten Jundiaí com lounge, bar e área de convívio' },
  { nome: 'Playground', numero: 11, x: 27.75, y: 36.3, texto: 'Diversão para as crianças.', foto: `${MIDIA}0ff940204a25c3f1.webp`, alt: 'Playground do Auten Jundiaí' },
  { nome: 'Fire place', numero: 4, x: 23.75, y: 77.5, texto: 'Estar externo ao ar livre.', foto: `${MIDIA}f6910e4193f319dc.webp`, alt: 'Fire place do Auten Jundiaí com lareira e estar externo' },
  { nome: 'Espaço wellness', numero: 18, x: 50.35, y: 54.3, texto: 'Sala de yoga e massagem.', foto: `${MIDIA}f0b4953d1d02109e.webp`, alt: 'Espaço wellness com sala de yoga' },
  { nome: 'Salão de festas', numero: 19, x: 52.1, y: 66.95, texto: 'Capacidade para 45 pessoas, com cozinha e lavabo.', foto: `${MIDIA}ce426ea55e7dfd21.webp`, alt: 'Salão de festas do Auten Jundiaí com cozinha independente' },
  { nome: 'Sala de jogos', numero: 26, x: 61.8, y: 55.05, texto: 'Bilhar, games e convívio.', foto: '/auten-jundiai/a004.jpg', alt: 'Sala de jogos do Auten Jundiaí' },
  { nome: 'Coworking', numero: 25, x: 64.3, y: 58.95, texto: 'Ambiente para home office.', foto: `${MIDIA}3720267e4d873f4e.webp`, alt: 'Coworking do Auten Jundiaí' },
  { nome: 'Fitness', numero: 24, x: 63.4, y: 68.55, texto: 'Equipado e integrado ao paisagismo.', foto: `${MIDIA}b828e66c14d0e0a9.webp`, alt: 'Academia do Auten Jundiaí equipada' },
  { nome: 'Pet care', numero: 22, x: 59.6, y: 71.1, texto: 'Cuidado e banho para os pets.', foto: `${MIDIA}4a3cd9136441b6ae.webp`, alt: 'Pet care do Auten Jundiaí' },
];

export default function AutenMapaDoLazer() {
  return <PlantaViva planta={IMPLANTACAO} ambientes={ESPACOS} rotuloDaLista="Espaços do pavimento térreo" />;
}
