import { DOMINIO_OFICIAL } from './indexacao.mjs';
import { CIDADES_ATENDIDAS, IMAGEM_COMPARTILHAMENTO, PERFIL_GOOGLE, REDES_SOCIAIS, SITE } from './site';

/**
 * Dados estruturados (schema.org) da imobiliária, em toda página do site: o
 * layout põe nas páginas em React, e comJsonLdDaImobiliaria nas landings de
 * HTML estático, que não passam pelo layout e até 31/12/2026 ficavam sem ele.
 *
 * legalName, taxID, endereço, telefone, ponto no mapa, horário e perfis
 * (sameAs) entram porque o Google usa esses campos para casar o site com a
 * empresa no Knowledge Panel e no Perfil da Empresa. Tudo aqui tem de bater com
 * o perfil: endereço, telefone e horário saem de lib/site.ts, conferidos nele.
 * São invisíveis ao visitante: indexação, não conteúdo de página.
 *
 * O @id deixa outras marcações apontarem para esta mesma empresa (o WebSite da
 * home a cita como publisher) em vez de repetir os dados.
 */
export const JSON_LD_IMOBILIARIA = {
  '@context': 'https://schema.org',
  '@type': 'RealEstateAgent',
  '@id': `${DOMINIO_OFICIAL}/#imobiliaria`,
  name: SITE.nome,
  legalName: SITE.razaoSocial,
  url: `${DOMINIO_OFICIAL}/`,
  logo: `${DOMINIO_OFICIAL}/logo-lotus-dourado.png`,
  image: IMAGEM_COMPARTILHAMENTO,
  telephone: SITE.telefone,
  // O prefixo "CNPJ " é rótulo de interface; o schema quer só o número.
  taxID: SITE.cnpj.replace(/\D/g, ''),
  description:
    'Imobiliária moderna de Jundiaí e Itupeva, voltada para um atendimento de excelência, com equipe de corretores segmentada por especialidade e por bairro.',
  // As 16 cidades que a Lotus atende, as mesmas da lista da home (lib/site,
  // decisão de 02/12/2026). De 13/11 a 02/12 eram só Jundiaí e Itupeva (D026).
  areaServed: [...CIDADES_ATENDIDAS],
  address: {
    '@type': 'PostalAddress',
    streetAddress: `${SITE.logradouro}, ${SITE.bairro}`,
    addressLocality: 'Jundiaí',
    addressRegion: 'SP',
    postalCode: SITE.cep,
    addressCountry: 'BR',
  },
  geo: { '@type': 'GeoCoordinates', latitude: PERFIL_GOOGLE.latitude, longitude: PERFIL_GOOGLE.longitude },
  hasMap: PERFIL_GOOGLE.url,
  openingHoursSpecification: PERFIL_GOOGLE.horario.map((h) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: h.dias,
    opens: h.abre,
    closes: h.fecha,
  })),
  sameAs: [PERFIL_GOOGLE.url, ...REDES_SOCIAIS],
  slogan: 'Grandes histórias têm endereço.',
};

/** A landing de HTML estático com o JSON-LD da imobiliária no fim do <head>. */
export function comJsonLdDaImobiliaria(html: string): string {
  const fimDoHead = html.indexOf('</head>');
  if (fimDoHead < 0) return html;
  const bloco = `<script type="application/ld+json">${JSON.stringify(JSON_LD_IMOBILIARIA)}</script>\n`;
  return html.slice(0, fimDoHead) + bloco + html.slice(fimDoHead);
}
