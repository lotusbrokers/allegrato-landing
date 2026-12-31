/**
 * CORREÇÃO DE CADASTRO — exceção deliberada, e temporária, à regra "o banco manda".
 *
 * Preço, metragem, bairro e estágio dos cards de lançamento vêm do dashboard; o
 * portal só lê. Quando um cadastro fica defasado em relação à tabela oficial, o
 * lugar certo de corrigir é lá. Este mapa cobre o intervalo entre descobrir o
 * erro e o cadastro ser atualizado.
 *
 * Cada correção só vale ENQUANTO o banco ainda trouxer o valor antigo (`de`).
 * Atualizado o cadastro no dashboard, a linha deixa de casar e o banco volta a
 * mandar sozinho — a correção nunca mascara um valor mais novo. Depois disso a
 * linha pode (e deve) ser apagada daqui.
 *
 * Módulo sem dependências de propósito: a regra é testável sem Supabase.
 */

/** Campos do cadastro que um card exibe e que podem ser corrigidos. */
export type CamposCorrigiveis = {
  nome: string;
  preco_texto: string | null;
  preco_num: number | null;
  specs: string | null;
  bairro: string | null;
  estagio: string | null;
};

type Campo = keyof CamposCorrigiveis;

/** `de` = valor que o banco traz hoje (null = campo vazio). `para` = valor certo. */
export type Correcao = {
  [C in Campo]: { campo: C; de: CamposCorrigiveis[C]; para: NonNullable<CamposCorrigiveis[C]> };
}[Campo];

/** A construtora já mostra a obra em andamento, e a Dashboard só traz a previsão: o card diz as duas coisas. */
const obraIniciada = (previsao: string): Correcao => ({
  campo: 'estagio',
  de: previsao,
  para: `Em obras · ${previsao.charAt(0).toLowerCase()}${previsao.slice(1)}`,
});

/**
 * Chave = slug da landing (o mesmo de hrefForSlug). O slug não muda quando o
 * nome é reescrito no dashboard — "Maxx Santa Ângela" segue sendo
 * maxx-santa-angela.
 *
 * Correções conferidas em 29/09/2026 contra o que o dashboard publicava. Os
 * preços da tabela de setembro/2026 da Santa Angela (Vigóre, Portal dos Lagos,
 * Resort Prime, Altos da Avenida, Allegrato) saíram em 05/10/2026: esses
 * empreendimentos passaram a "valor a consultar" (lib/preco-sob-consulta.ts), e
 * deixar o valor vencido aqui o faria voltar sozinho no dia em que algum saísse
 * de lá. Ficaram as correções que não são de preço.
 *
 * Estágio e dormitórios acertados em 31/12/2026, para o filtro de fase e os
 * cards: o estágio é o que a página da construtora dizia nesse dia, a data é a
 * da própria Dashboard, e metragem e dormitórios são os da landing.
 */
export const CORRECOES_DE_CADASTRO: Record<string, Correcao[]> = {
  'portal-dos-lagos': [
    // O cadastro está sem estágio; o loteamento está entregue.
    { campo: 'estagio', de: null, para: 'Entregue' },
  ],
  'resort-prime': [
    { campo: 'specs', de: 'Apartamentos de 68 a 112 m²', para: '68–112 m² · 2 e 3 dorms' },
  ],
  'maxx-santa-angela': [
    // O nome oficial é sem acento (como na landing). O slug não muda: slugify
    // já tirava o acento, e o lead continua casando pela linha crua do banco.
    { campo: 'nome', de: 'Maxx Santa Ângela', para: 'Maxx Santa Angela' },
    // O Maxx fica na Vila Galvão (Rua João Tonini, 400) e parte de 71 m².
    { campo: 'bairro', de: 'Horto Florestal', para: 'Vila Galvão' },
    { campo: 'specs', de: '51–98 m² · 2 e 3 dorms', para: '71–98 m² · 2 e 3 dorms' },
  ],
  // O site oficial da Tebas mostra o Authoria como "Pronto para morar" (conferido
  // em 06/10/2026, cobrado na auditoria); a Dashboard ainda trazia a previsão.
  authoria: [
    { campo: 'estagio', de: 'Entrega prevista para julho de 2026', para: 'Pronto para morar' },
    { campo: 'specs', de: '137–212 m²', para: '137–212 m² · 3 e 4 suítes' },
  ],
  // Erro de digitação que aparecia no filtro de /lotus-lancamentos e na página
  // da Mac Lucer. A landing diz "Obras iniciadas" (conferido em 31/12/2026).
  maita: [{ campo: 'estagio', de: 'Entrega prevista para ferveiro 2027', para: 'Em obras · entrega prevista para fevereiro de 2027' }],
  // Tabela da Santa Angela válida a partir de 01/10/2026, enviada pela Lotus em
  // 05/10/2026: 32 lotes, o menor de 250 m² (quadra P) por R$ 461.734,74. A
  // metragem "a partir de 250 m²" continua certa.
  'reserva-castanheira': [
    { campo: 'preco_texto', de: 'a partir de R$ 460.582', para: 'a partir de R$ 461.734' },
    { campo: 'preco_num', de: 460582, para: 461734.74 },
    { campo: 'estagio', de: null, para: 'Em obras' },
  ],
  // O Altissimi (Rua Aristides Mariotti, 142) fica no Recanto Quarto
  // Centenário: é o bairro do CEP 13211-740 nos Correios (a rua até o nº 729) e
  // o que a landing e a página do condomínio dizem. A Dashboard trazia "Retiro"
  // (conferido em 16/10/2026). O Manawa, na mesma rua, não vem da Dashboard: o
  // card dele é o de lib/developments.ts, corrigido lá.
  altissimi: [{ campo: 'bairro', de: 'Retiro', para: 'Recanto Quarto Centenário' }],
  allegrato: [{ campo: 'estagio', de: 'Obras', para: 'Em obras' }],
  gioviale: [obraIniciada('Entrega prevista para 2027')],
  vigore: [obraIniciada('Entrega prevista para outubro de 2028')],
  'jardins-do-horto': [
    obraIniciada('Entrega prevista para o 2º semestre de 2027'),
    { campo: 'specs', de: '72–95 m²', para: '72–95 m² · 2 e 3 dorms' },
  ],
  'terrace-serra-do-japi': [obraIniciada('Entrega prevista para abril 2027')],
  'auten-jundiai': [
    obraIniciada('Entrega prevista para abr./2029'),
    { campo: 'specs', de: '128–264 m²', para: '128–264 m² · 3 e 4 suítes' },
  ],
  'auten-serrah': [
    { campo: 'estagio', de: null, para: 'Breve lançamento' },
    { campo: 'specs', de: '69,79 e 113,95', para: '69–113 m² · 2 e 3 dorms' },
  ],
  'vistta-castanho': [obraIniciada('Entrega prevista para jun/2027 (infra + portaria) + 6 meses lazer/clube')],
  'lago-samambaia': [obraIniciada('Entrega prevista para mai./2027')],
  // A Applausi anunciou a conclusão e a entrega final em 10/12/2026.
  'villaggio-engordadouro': [
    { campo: 'nome', de: 'Villagio Engordadouro', para: 'Villaggio Engordadouro' },
    { campo: 'estagio', de: 'Entrega prevista para 1ª Fase Agosto/25 ENTREGUE 2ª Fase Fevereiro/26 3ª Fase Agosto/2026', para: 'Entregue' },
  ],
  'gran-ville-santo-angelo': [{ campo: 'estagio', de: null, para: 'Em obras' }],
  'brisas-do-japi': [
    obraIniciada('Entrega prevista: mar/2028 (fase 3, torres 1 e 2) e dez/2028 (fase 4, torres 3 a 5)'),
    { campo: 'specs', de: '34–66 m²', para: '34–66 m² · studios e 2 dorms' },
  ],
  // "Obras iniciadas" é da landing. A previsão já passou, mas no site da Sebel
  // ele segue em "Lançamentos", fora de "Obras Realizadas": falta ela confirmar.
  'sky-videiras': [
    obraIniciada('Entrega prevista para outubro 2026'),
    { campo: 'specs', de: '56-71m 2 e 3 dorms', para: '56–83 m² · 2 e 3 dorms' },
  ],
  oasis: [{ campo: 'estagio', de: null, para: 'Lançamento' }],
  vivarte: [
    { campo: 'estagio', de: null, para: 'Lançamento' },
    { campo: 'specs', de: '65–78 m²', para: '65–78 m² · 2 e 3 dorms' },
  ],
  'best-view-residence': [{ campo: 'specs', de: '2 vagas por unidade', para: '62–78 m² · 2 e 3 dorms · 2 vagas' }],
  // O site da MRV mostra "Em Construção" (conferido em 31/12/2026).
  'reserva-di-medeiros': [
    { campo: 'estagio', de: 'Lançamento', para: 'Em obras' },
    { campo: 'specs', de: '43,78 m² a 46,14', para: '43–46 m² · 2 dorms' },
  ],
  'edificio-trend': [{ campo: 'specs', de: '26m² a 106', para: '26–106 m² · studios e apartamentos' }],
  odeon: [{ campo: 'specs', de: '95,85–112,3 m²', para: '95,85–112,3 m² · 2 e 3 dorms' }],
};

const vazio = (v: unknown): boolean =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

/** O banco ainda traz o valor antigo? Vazio casa com vazio; texto ignora espaço nas pontas. */
function aindaDefasado(atual: unknown, de: unknown): boolean {
  if (vazio(atual) || vazio(de)) return vazio(atual) && vazio(de);
  if (typeof de === 'number') return Number(atual) === de;
  return String(atual).trim() === String(de).trim();
}

/**
 * Devolve o cadastro com as correções que ainda se aplicam. Não altera o
 * objeto recebido; sem correção aplicável, devolve o próprio objeto.
 */
export function corrigirCadastro<T extends CamposCorrigiveis>(
  row: T,
  slug: string | null | undefined,
  correcoes: Record<string, Correcao[]> = CORRECOES_DE_CADASTRO,
): T {
  const aplicaveis = (slug ? correcoes[slug] ?? [] : []).filter((c) => aindaDefasado(row[c.campo], c.de));
  if (aplicaveis.length === 0) return row;

  const corrigido: CamposCorrigiveis = {
    nome: row.nome,
    preco_texto: row.preco_texto,
    preco_num: row.preco_num,
    specs: row.specs,
    bairro: row.bairro,
    estagio: row.estagio,
  };
  for (const c of aplicaveis) Object.assign(corrigido, { [c.campo]: c.para });
  return { ...row, ...corrigido };
}
