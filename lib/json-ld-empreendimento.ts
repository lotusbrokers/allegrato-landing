const SITE = 'https://www.lotusbrokers.com.br';

/**
 * Dados estruturados (schema.org) de um lançamento: o que o Google lê para
 * entender que a página é de um empreendimento, e não só da imobiliária.
 *
 * Pedido da tarefa 10 do roteiro de SEO de 12/2026: 15 landings em React só
 * tinham o JSON-LD da Lotus (RealEstateAgent, do layout), enquanto as outras 23
 * já descreviam o empreendimento. Modelo: o bloco do Vila Triunfo
 * (public/vila-triunfo/index.html), com link, foto, construtora e plantas.
 *
 * Só entra o que a própria landing mostra. Campo sem dado na página fica de
 * fora (unidades, pet, CEP), em vez de um valor chutado.
 *
 * Módulo puro, para o teste importar sem o resto da página.
 */

type Planta = { nome: string; m2: number; dormitorios?: number };

type Comum = {
  nome: string;
  /** Caminho da landing no site, ex.: '/allegrato'. */
  caminho: string;
  /** Frase curta com os fatos da página (tipo, metragens, bairro), como no Vigóre. */
  descricao: string;
  /** Foto principal, caminho no site (a da prévia de link). */
  foto: string;
  construtora: string;
  /**
   * PostalAddress não tem campo de bairro: ele vai junto da rua, como no Vigóre.
   * Página sem rua (endereço só no atendimento) fica só com a cidade, e o bairro
   * vai na descrição.
   */
  endereco: { rua?: string; bairro?: string; cidade: string; cep?: string };
  lazer: readonly string[];
};

/**
 * ApartmentComplex para prédio; Residence para loteamento, como nas landings que
 * já tinham (Reserva Castanheira, Lago Samambaia). Unidades, pet e plantas só
 * existem no prédio: o schema.org não tem os dois primeiros em Residence, e lote
 * não tem planta.
 */
export type Empreendimento =
  | (Comum & {
      tipo: 'ApartmentComplex';
      unidades?: number;
      aceitaPet?: boolean;
      plantas?: readonly Planta[];
    })
  | (Comum & { tipo: 'Residence' });

export function jsonLdDoEmpreendimento(e: Empreendimento) {
  const { rua, bairro, cidade, cep } = e.endereco;
  const predio = e.tipo === 'ApartmentComplex' ? e : null;
  return {
    '@context': 'https://schema.org',
    '@type': e.tipo,
    name: e.nome,
    url: `${SITE}${e.caminho}`,
    description: e.descricao,
    image: `${SITE}${e.foto}`,
    address: {
      '@type': 'PostalAddress',
      ...(rua ? { streetAddress: bairro ? `${rua} - ${bairro}` : rua } : {}),
      addressLocality: cidade,
      addressRegion: 'SP',
      ...(cep ? { postalCode: cep } : {}),
      addressCountry: 'BR',
    },
    ...(predio?.unidades ? { numberOfAccommodationUnits: predio.unidades } : {}),
    ...(predio?.aceitaPet ? { petsAllowed: true } : {}),
    amenityFeature: e.lazer.map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    ...(predio?.plantas?.length
      ? {
          accommodationFloorPlan: predio.plantas.map((p) => ({
            '@type': 'FloorPlan',
            name: p.nome,
            // MTK: metro quadrado no código UN/CEFACT que o schema.org usa.
            floorSize: { '@type': 'QuantitativeValue', value: p.m2, unitCode: 'MTK' },
            ...(p.dormitorios ? { numberOfBedrooms: p.dormitorios } : {}),
          })),
        }
      : {}),
    // Place não tem campo de construtora; additionalProperty é o jeito do schema.org.
    additionalProperty: { '@type': 'PropertyValue', name: 'Construtora', value: e.construtora },
  };
}
