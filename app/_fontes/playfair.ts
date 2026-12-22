import localFont from 'next/font/local';

/**
 * Playfair Display dos títulos de /por-que-meu-imovel-nao-vende, no peso 400 e
 * em negrito no destaque. É o mesmo arquivo variável (400 a 900) das landings
 * Avalon e SKY Videiras; o módulo é à parte porque o next/font pré-carrega tudo
 * o que o módulo declara, e aqui não entram o itálico nem a Montserrat (ver
 * app/_fontes/playfair-montserrat.ts).
 */
export const playfair = localFont({
  src: './playfair-display-latin.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-playfair',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});
