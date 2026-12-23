import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cartoesDosEstudos,
  dataCompleta,
  emPercentual,
  emPercentualAoAno,
  emReais,
  lerEdicao,
  lerEstudo,
  linhasDoComparativo,
  linhasDoHistorico,
  mesPorExtenso,
  mesSeguinte,
  montarPagina,
  resumoDaEdicao,
  variacaoEmTexto,
  type Edicao,
  type Estudo,
  type LancamentoDaVitrine,
} from './investidor.ts';

/** Uma linha completa de portal_investidor_estudos, como o PostgREST devolve. */
function linhaDeEstudo(diferencas: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    edicao_id: 'ed-dez',
    lancamento_id: 'lanc-a',
    perfil: 'valorizacao',
    entrega_prevista: '2027-12-01',
    o_que_mudou: 'Tabela subiu 2%.',
    tir_conservador: 9.1,
    tir_base: 13.4,
    tir_otimista: 17.8,
    valorizacao_conservador: 12,
    valorizacao_base: 24.5,
    valorizacao_otimista: 33,
    aluguel_conservador: 4.1,
    aluguel_base: 5.2,
    aluguel_otimista: 6,
    lucro_conservador: 52000,
    lucro_base: 98000,
    lucro_otimista: 140000,
    preco_m2_tabela: '9800.00',
    preco_m2_prontos: 11200,
    aluguel_medio: 3100,
    incc_aa: 6.8,
    custos_revenda: 8,
    meses_media: 24,
    entrada_pct: 10,
    entrada_valor: 40000,
    parcelas_qtd: 36,
    parcela_valor: 1500,
    reforcos_qtd: 3,
    reforco_valor: 12000,
    chaves_pct: 60,
    chaves_valor: 240000,
    ...diferencas,
  };
}

const estudo = (diferencas: Record<string, unknown> = {}): Estudo => {
  const lido = lerEstudo(linhaDeEstudo(diferencas));
  assert.ok(lido, 'a linha de exemplo precisa ser válida');
  return lido;
};

const edicao = (id: string, mes: string, resumo = ''): Edicao => ({
  id,
  mes,
  publicadaEm: `${mes}-05`,
  proximaAtualizacao: `${mesSeguinte(mes)}-05`,
  resumo,
});

/** Item da vitrine: o id é o slug da landing. */
const naVitrine = (slug: string, name: string, diferencas: Partial<LancamentoDaVitrine> = {}): LancamentoDaVitrine => ({
  id: slug,
  name,
  neighborhood: 'Medeiros',
  city: 'Jundiaí',
  stage: 'Lançamento',
  builder: 'Construtora X',
  price: 'R$ 401.488',
  href: `/${slug}`,
  ...diferencas,
});

/** Id da linha na Dash → slug da landing, como lib/investidor-dados.ts monta. */
const SLUGS = new Map([
  ['lanc-a', 'allegrato'],
  ['lanc-b', 'vigore'],
  ['vendido', 'altos-da-avenida'],
]);

const ALLEGRATO = naVitrine('allegrato', 'Allegrato');
const VIGORE = naVitrine('vigore', 'Vigóre');

test('lerEstudo lê a linha completa, com número vindo como texto', () => {
  const e = estudo();
  assert.equal(e.lancamentoId, 'lanc-a');
  assert.equal(e.perfil, 'valorizacao');
  assert.equal(e.entrega, '2027-12');
  assert.deepEqual(e.cenarios.base, { tir: 13.4, valorizacao: 24.5, aluguel: 5.2, lucro: 98000 });
  assert.equal(e.premissas.precoM2Tabela, 9800);
  assert.equal(e.premissas.mesesDaMedia, 24);
  assert.equal(e.fluxo.parcelas, 36);
  assert.equal(e.oQueMudou, 'Tabela subiu 2%.');
});

test('lerEstudo aceita cenário com valorização e lucro negativos, e meses da média vazio', () => {
  const e = lerEstudo(linhaDeEstudo({ valorizacao_conservador: -3, lucro_conservador: -15000, meses_media: null }));
  assert.equal(e?.cenarios.conservador.valorizacao, -3);
  assert.equal(e?.cenarios.conservador.lucro, -15000);
  assert.equal(e?.premissas.mesesDaMedia, null);
});

test('lerEstudo deixa de fora a linha com número faltando ou fora do lugar', () => {
  const invalidas: Record<string, unknown>[] = [
    { tir_otimista: null },
    { aluguel_base: undefined },
    { preco_m2_tabela: 0 },
    { aluguel_medio: 'consultar' },
    { custos_revenda: 120 },
    { entrada_pct: -5 },
    { parcelas_qtd: 36.5 },
    { meses_media: 'dois anos' },
    { meses_media: 0 },
    { perfil: 'especulacao' },
    { entrega_prevista: 'em breve' },
    { lancamento_id: '' },
    { edicao_id: null },
  ];
  for (const diferenca of invalidas) {
    assert.equal(lerEstudo(linhaDeEstudo(diferenca)), null, JSON.stringify(diferenca));
  }
  assert.equal(lerEstudo(null), null);
  assert.equal(lerEstudo('linha'), null);
});

test('lerEdicao lê o mês e o dia, e pega o dia de Brasília de um timestamp', () => {
  assert.deepEqual(
    lerEdicao({ id: 'ed-dez', mes: '2026-12-01', publicada_em: '2026-12-22T01:30:00+00:00', proxima_atualizacao: '2027-01-05', resumo: ' Dois lançamentos novos. ' }),
    { id: 'ed-dez', mes: '2026-12', publicadaEm: '2026-12-21', proximaAtualizacao: '2027-01-05', resumo: 'Dois lançamentos novos.' },
  );
  assert.equal(lerEdicao({ id: 'x', mes: 'dezembro' }), null);
  assert.equal(lerEdicao({ mes: '2026-12-01' }), null);
  assert.equal(lerEdicao({ id: 'x', mes: '2026-12-01' })?.publicadaEm, null);
});

test('montarPagina sem edição, ou sem estudo de lançamento da vitrine, não mostra estudo', () => {
  const vazia = { edicao: null, anterior: null, lancamentos: [], historico: [] };
  const dezembro = [edicao('ed-dez', '2026-12')];
  assert.deepEqual(montarPagina([], [], [ALLEGRATO], SLUGS), vazia);
  assert.deepEqual(montarPagina(dezembro, [], [ALLEGRATO], SLUGS), vazia);
  // Lançamento fora da vitrine ("Publicar no site" desligado, vendido).
  assert.deepEqual(montarPagina(dezembro, [estudo()], [VIGORE], SLUGS), vazia);
  // Estudo de linha que a Dash não mostra ao site.
  assert.deepEqual(montarPagina(dezembro, [estudo({ lancamento_id: 'sem-linha' })], [ALLEGRATO], SLUGS), vazia);
});

test('montarPagina mostra a edição mais recente, só com os lançamentos da vitrine, em ordem de nome', () => {
  const edicoes = [edicao('ed-nov', '2026-11', 'Primeira edição.'), edicao('ed-dez', '2026-12', 'Entrou o Vigóre.')];
  const estudos = [
    estudo({ edicao_id: 'ed-nov', lancamento_id: 'lanc-a', tir_base: 13.1 }),
    estudo({ edicao_id: 'ed-dez', lancamento_id: 'lanc-a', tir_base: 13.4 }),
    estudo({ edicao_id: 'ed-dez', lancamento_id: 'lanc-b', tir_base: 11 }),
    estudo({ edicao_id: 'ed-dez', lancamento_id: 'vendido', tir_base: 20 }),
  ];
  const pagina = montarPagina(edicoes, estudos, [VIGORE, ALLEGRATO], SLUGS);

  assert.equal(pagina.edicao?.id, 'ed-dez');
  assert.equal(pagina.anterior?.id, 'ed-nov');
  assert.deepEqual(pagina.lancamentos.map((l) => [l.lancamento.name, l.variacaoDaTir]), [
    ['Allegrato', 0.3],
    ['Vigóre', null],
  ]);
  assert.deepEqual(pagina.historico.map((e) => e.id), ['ed-dez', 'ed-nov']);
});

test('montarPagina pula a edição nova sem estudo e a que só tem lançamento fora da vitrine', () => {
  const edicoes = [edicao('ed-out', '2026-10'), edicao('ed-nov', '2026-11'), edicao('ed-dez', '2026-12')];
  const estudos = [
    estudo({ edicao_id: 'ed-out', lancamento_id: 'lanc-a' }),
    estudo({ edicao_id: 'ed-nov', lancamento_id: 'vendido' }),
  ];
  const pagina = montarPagina(edicoes, estudos, [ALLEGRATO], SLUGS);
  assert.equal(pagina.edicao?.id, 'ed-out');
  assert.equal(pagina.anterior, null);
  assert.equal(pagina.lancamentos.length, 1);
});

test('duas linhas da Dash com a mesma landing viram um cartão só', () => {
  const slugs = new Map([...SLUGS, ['lanc-a-repetido', 'allegrato']]);
  const pagina = montarPagina(
    [edicao('ed-dez', '2026-12')],
    [estudo({ tir_base: 13.4 }), estudo({ lancamento_id: 'lanc-a-repetido', tir_base: 9 })],
    [ALLEGRATO],
    slugs,
  );
  assert.deepEqual(pagina.lancamentos.map((l) => [l.lancamento.id, l.estudo.cenarios.base.tir]), [['allegrato', 13.4]]);
});

test('formatos em português', () => {
  assert.equal(emPercentual(12.345), '12,3%');
  assert.equal(emPercentual(-3), '-3,0%');
  assert.equal(emPercentualAoAno(13.4), '13,4% a.a.');
  assert.equal(emReais(401488.4), 'R$ 401.488');
  assert.equal(mesPorExtenso('2026-03'), 'março de 2026');
  assert.equal(mesSeguinte('2026-12'), '2027-01');
  assert.equal(mesSeguinte('2026-09'), '2026-10');
  assert.equal(dataCompleta('2026-12-21'), '21/12/2026');
  assert.equal(variacaoEmTexto(null), 'novo');
  assert.equal(variacaoEmTexto(0), '= estável');
  assert.equal(variacaoEmTexto(-0), '= estável');
  assert.equal(variacaoEmTexto(0.3), '↑ 0,3 p.p.');
  assert.equal(variacaoEmTexto(-1.2), '↓ 1,2 p.p.');
});

test('cartão e estudo completo, com o que mudou desde a edição anterior', () => {
  const pagina = montarPagina(
    [edicao('ed-nov', '2026-11'), edicao('ed-dez', '2026-12')],
    [estudo({ edicao_id: 'ed-nov' }), estudo({ edicao_id: 'ed-dez', parcelas_qtd: 0, parcela_valor: 0 })],
    [naVitrine('allegrato', 'Allegrato', { price: null, builder: '' })],
    SLUGS,
  );
  const [cartao] = cartoesDosEstudos(pagina);
  assert.equal(cartao.id, 'allegrato');
  assert.equal(cartao.href, '/allegrato');
  assert.equal(cartao.apoio, 'Medeiros · Entrega 12/2027');
  assert.equal(cartao.preco, 'Valor a consultar');
  assert.equal(cartao.tir, '13,4%');
  assert.deepEqual(cartao.cenarios.map((c) => [c.nome, c.tir, c.destaque]), [
    ['Conservador', '9,1% a.a.', false],
    ['Base', '13,4% a.a.', true],
    ['Otimista', '17,8% a.a.', false],
  ]);
  assert.match(cartao.cenarios[1].descricao, /últimos 24 meses no bairro/);
  assert.deepEqual(cartao.fluxo.map((f) => f.valor), ['10% · R$ 40.000', 'Sem parcelas', '3x R$ 12.000', '60% · R$ 240.000']);
  assert.equal(cartao.premissas[2].valor, 'R$ 3.100/mês');
  assert.deepEqual(cartao.oQueMudou, { desde: 'novembro de 2026', texto: 'Tabela subiu 2%.' });
});

test('na primeira edição não há "o que mudou", e a variação sai como novo', () => {
  const pagina = montarPagina([edicao('ed-dez', '2026-12')], [estudo()], [ALLEGRATO], SLUGS);
  assert.equal(cartoesDosEstudos(pagina)[0].oQueMudou, null);
  assert.equal(linhasDoComparativo(pagina)[0].variacao, 'novo');
  assert.equal(linhasDoComparativo(pagina)[0].precoM2, 'R$ 9.800');
});

test('resumo do topo: média da TIR base, maior valorização e próxima atualização', () => {
  const pagina = montarPagina(
    [edicao('ed-dez', '2026-12')],
    [estudo({ tir_base: 12, valorizacao_base: 20 }), estudo({ lancamento_id: 'lanc-b', tir_base: 13, valorizacao_base: 31.5 })],
    [ALLEGRATO, VIGORE],
    SLUGS,
  );
  assert.deepEqual(resumoDaEdicao(pagina), [
    { rotulo: 'Lançamentos analisados', valor: '2' },
    { rotulo: 'TIR média, cenário base', valor: '12,5% a.a.' },
    { rotulo: 'Maior valorização projetada', valor: '31,5%' },
    { rotulo: 'Próxima atualização', valor: '05/01' },
  ]);
  assert.deepEqual(resumoDaEdicao({ edicao: null, anterior: null, lancamentos: [], historico: [] }), []);
});

test('histórico marca a edição atual', () => {
  const pagina = montarPagina(
    [edicao('ed-nov', '2026-11', 'Primeira edição.'), edicao('ed-dez', '2026-12', 'Entrou o Vigóre.')],
    [estudo({ edicao_id: 'ed-nov' }), estudo({ edicao_id: 'ed-dez' })],
    [ALLEGRATO],
    SLUGS,
  );
  assert.deepEqual(linhasDoHistorico(pagina), [
    { mes: 'Dezembro de 2026', nota: 'Edição atual. Entrou o Vigóre.', atual: true },
    { mes: 'Novembro de 2026', nota: 'Primeira edição.', atual: false },
  ]);
});
