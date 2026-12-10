import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  COTA_DE_REFERENCIA,
  LINHAS_MCMV,
  LINHA_DE_MERCADO,
  TAXA_DE_MERCADO_DA_CAIXA,
  TETO_DO_FGTS,
  emMilhares,
  emPercentual,
  emReais,
  idadeEmMeses,
  lerData,
  lerReais,
  linhaDaRenda,
  mascararData,
  mascararReais,
  prazoEmTexto,
  simular,
  taxaMensal,
  type DataSimples,
  type EntradaDaSimulacao,
} from './simulador-financiamento.ts';

const HOJE = new Date(2026, 11, 9); // 09/12/2026, data local
const nascido = (texto: string): DataSimples => {
  const d = lerData(texto);
  assert.ok(d, `data de teste inválida: ${texto}`);
  return d;
};
const entrada = (e: Partial<EntradaDaSimulacao> & { nascimento?: DataSimples }): EntradaDaSimulacao => ({
  rendaMensal: 13_000,
  nascimento: nascido('12/03/1990'),
  tresAnosDeFgts: true,
  saldoFgts: 0,
  ...e,
});

test('as faixas do MCMV batem com a tabela do Ministério (Sudeste)', () => {
  const tabela = LINHAS_MCMV.map((l) => [l.rendaAte, l.taxaCotista, l.taxaNaoCotista]);
  assert.deepEqual(tabela, [
    [2160, 4.25, 4.75],
    [2850, 4.5, 5],
    [3200, 4.75, 5.25],
    [3500, 5, 5.5],
    [4000, 5.5, 6],
    [5000, 6.5, 7],
    [9600, 7.66, 8.16],
    [13_000, 10, 10],
  ]);
  for (const l of LINHAS_MCMV.slice(0, 7)) {
    assert.ok(Math.abs(l.taxaNaoCotista - l.taxaCotista - 0.5) < 1e-9, `${l.nome}: cotista paga 0,5 ponto a menos`);
  }
  assert.ok(LINHAS_MCMV.every((l) => l.tipoDeTaxa === 'nominal'));
});

test('a renda escolhe a linha, com os limites de cada faixa incluídos', () => {
  assert.equal(linhaDaRenda(3200).nome, 'Minha Casa, Minha Vida, Faixa 1');
  assert.equal(linhaDaRenda(3200.01).nome, 'Minha Casa, Minha Vida, Faixa 2');
  assert.equal(linhaDaRenda(5000).taxaCotista, 6.5);
  assert.equal(linhaDaRenda(5000.01).nome, 'Minha Casa, Minha Vida, Faixa 3');
  assert.equal(linhaDaRenda(9600.01).nome, 'Minha Casa, Minha Vida, Faixa 4 (Classe Média)');
  assert.equal(linhaDaRenda(13_000).tetoDoImovel, 600_000);
  assert.equal(linhaDaRenda(13_000.01), LINHA_DE_MERCADO);
});

test('subsídio e teto que varia por cidade só nas Faixas 1 e 2', () => {
  for (const l of LINHAS_MCMV) {
    const faixa12 = l.rendaAte <= 5000;
    assert.equal(l.subsidioAte, faixa12 ? 55_000 : null, l.nome);
    assert.equal(l.tetoMinimo, faixa12 ? 210_000 : undefined, l.nome);
  }
  assert.equal(linhaDaRenda(9600).tetoDoImovel, 400_000);
});

test('taxa de mercado: a média da Caixa, efetiva ao ano', () => {
  assert.equal(TAXA_DE_MERCADO_DA_CAIXA.taxa, 11.97);
  assert.equal(LINHA_DE_MERCADO.taxaCotista, TAXA_DE_MERCADO_DA_CAIXA.taxa);
  assert.equal(LINHA_DE_MERCADO.taxaNaoCotista, TAXA_DE_MERCADO_DA_CAIXA.taxa);
  assert.equal(LINHA_DE_MERCADO.tipoDeTaxa, 'efetiva');
  assert.equal(LINHA_DE_MERCADO.tetoDoImovel, null);
  // efetiva: 12 meses compostos devolvem a taxa do ano
  const mensal = taxaMensal(LINHA_DE_MERCADO, false);
  assert.ok(Math.abs((1 + mensal) ** 12 - 1.1197) < 1e-12);
  // nominal: divide por 12
  assert.ok(Math.abs(taxaMensal(linhaDaRenda(9000), true) - 0.0766 / 12) < 1e-12);
  assert.ok(Math.abs(taxaMensal(linhaDaRenda(9000), false) - 0.0816 / 12) < 1e-12);
});

test('datas digitadas', () => {
  assert.equal(mascararData('1'), '1');
  assert.equal(mascararData('1203'), '12/03');
  assert.equal(mascararData('12031990'), '12/03/1990');
  assert.equal(mascararData('12/03/19901'), '12/03/1990');
  assert.deepEqual(lerData('12/03/1990'), { ano: 1990, mes: 3, dia: 12 });
  assert.equal(lerData('31/02/1990'), null, 'fevereiro não tem 31');
  assert.equal(lerData('29/02/2023'), null);
  assert.deepEqual(lerData('29/02/2024'), { ano: 2024, mes: 2, dia: 29 });
  assert.equal(lerData('12/13/1990'), null);
  assert.equal(lerData('01/01/1899'), null);
  assert.equal(lerData('12/03/90'), null);
});

test('idade em meses completos', () => {
  assert.equal(idadeEmMeses(nascido('12/03/1990'), HOJE), 36 * 12 + 8, 'faz 9 meses só no dia 12');
  assert.equal(idadeEmMeses(nascido('09/12/1990'), HOJE), 36 * 12, 'aniversário hoje');
  assert.equal(idadeEmMeses(nascido('10/12/2008'), HOJE), 17 * 12 + 11);
});

test('valores digitados e escritos', () => {
  assert.equal(mascararReais('8500'), '8.500');
  assert.equal(mascararReais('R$ 1.250.000,'), '1.250.000');
  assert.equal(mascararReais('007'), '7');
  assert.equal(mascararReais(''), '');
  assert.equal(lerReais('8.500'), 8500);
  assert.equal(lerReais(''), 0);
  assert.equal(emReais(3899.6), 'R$ 3.900');
  assert.equal(emMilhares(455_999), 'R$ 455 mil');
  assert.equal(emMilhares(1_000_000), 'R$ 1 milhão');
  assert.equal(emMilhares(1_259_000), 'R$ 1,25 milhão');
  assert.equal(emMilhares(2_400_000), 'R$ 2,4 milhões');
  assert.equal(emPercentual(7.66), '7,66%');
  assert.equal(emPercentual(10), '10%');
  assert.equal(prazoEmTexto(420), '35 anos');
  assert.equal(prazoEmTexto(115), '9 anos e 7 meses');
  assert.equal(prazoEmTexto(13), '1 ano e 1 mês');
});

test('Faixa 4: 30% da renda no SAC, imóvel com 20% de entrada e o FGTS dentro dela', () => {
  const r = simular(entrada({ saldoFgts: 30_000 }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.linha.nome, 'Minha Casa, Minha Vida, Faixa 4 (Classe Média)');
  assert.equal(r.taxaAnual, 10);
  assert.equal(r.prazoMeses, 420);
  assert.equal(r.financiamento, 364_000);
  assert.equal(r.primeiraParcela, 3900, 'a primeira parcela é os 30% da renda');
  assert.equal(r.ultimaParcela, 874);
  assert.equal(r.valorDoImovel, 455_000);
  assert.equal(r.entrada, 91_000);
  assert.equal(r.fgtsNaEntrada, 30_000);
  assert.equal(r.limitadoPeloTeto, false);
});

test('FGTS maior que 20%: vira a entrada toda e o imóvel cresce', () => {
  const r = simular(entrada({ saldoFgts: 200_000 }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.financiamento, 364_000);
  assert.equal(r.valorDoImovel, 564_000);
  assert.equal(r.entrada, 200_000);
  assert.equal(r.fgtsNaEntrada, 200_000);
});

test('sem os 3 anos de carteira, o saldo do FGTS não entra', () => {
  const r = simular(entrada({ tresAnosDeFgts: false, saldoFgts: 100_000 }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.valorDoImovel, 455_000);
  assert.equal(r.fgtsNaEntrada, 0);
});

test('teto da Faixa 3: o imóvel para em R$ 400 mil e o FGTS diminui o financiamento', () => {
  const r = simular(entrada({ rendaMensal: 9600, nascimento: nascido('01/01/2000'), saldoFgts: 150_000 }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.taxaAnual, 7.66);
  assert.equal(r.limitadoPeloTeto, true);
  assert.equal(r.valorDoImovel, 400_000);
  assert.equal(r.financiamento, 250_000);
  assert.equal(r.entrada, 150_000);
  assert.equal(r.fgtsNaEntrada, 150_000);
  assert.ok(r.primeiraParcela < 9600 * 0.3);
});

test('FGTS só em imóvel de até R$ 2,25 milhões: o imóvel para no teto ou passa dele sem o FGTS', () => {
  assert.equal(TETO_DO_FGTS, 2_250_000);
  const noTeto = simular(entrada({ rendaMensal: 70_000, saldoFgts: 600_000 }), HOJE);
  assert.ok(noTeto.ok);
  assert.equal(noTeto.valorDoImovel, 2_250_000);
  assert.equal(noTeto.financiamento, 1_650_000, 'o FGTS que passa dos 20% diminui o financiamento');
  assert.equal(noTeto.fgtsNaEntrada, 600_000);
  assert.equal(noTeto.fgtsLimitadoPeloTeto, true);

  const acima = simular(entrada({ rendaMensal: 100_000, saldoFgts: 100_000 }), HOJE);
  assert.ok(acima.ok);
  assert.ok(acima.valorDoImovel > TETO_DO_FGTS);
  assert.equal(acima.fgtsNaEntrada, 0);
  assert.equal(acima.fgtsLimitadoPeloTeto, true);

  const longe = simular(entrada({ saldoFgts: 30_000 }), HOJE);
  assert.ok(longe.ok);
  assert.equal(longe.fgtsLimitadoPeloTeto, false);
});

test('FGTS maior que o teto da faixa do MCMV: a compra sai sem financiamento', () => {
  const r = simular(entrada({ rendaMensal: 2000, saldoFgts: 400_000 }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.valorDoImovel, 275_000);
  assert.equal(r.financiamento, 0);
  assert.equal(r.primeiraParcela, 0);
  assert.equal(r.fgtsNaEntrada, 275_000);
  assert.equal(r.limitadoPeloTeto, true);
  assert.equal(r.fgtsLimitadoPeloTeto, false, 'quem limitou o imóvel foi o teto do MCMV');
});

test('renda acima de R$ 13 mil: taxa de mercado e entrada de pelo menos 20%', () => {
  const r = simular(entrada({ rendaMensal: 20_000, nascimento: nascido('20/06/1985'), tresAnosDeFgts: false }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.linha, LINHA_DE_MERCADO);
  assert.equal(r.taxaAnual, 11.97);
  assert.equal(r.valorDoImovel, 632_000);
  assert.equal(r.financiamento, 505_000);
  assert.ok(r.financiamento <= r.valorDoImovel * COTA_DE_REFERENCIA);
  assert.ok(r.primeiraParcela <= 20_000 * 0.3);
});

test('a idade encurta o prazo: idade + prazo até 80 anos e 6 meses', () => {
  const r = simular(entrada({ nascimento: nascido('01/01/1956') }), HOJE);
  assert.ok(r.ok);
  assert.equal(r.prazoMeses, 80 * 12 + 6 - (70 * 12 + 11));
  assert.equal(prazoEmTexto(r.prazoMeses), '9 anos e 7 meses');
  assert.ok(r.financiamento < 364_000);
});

test('quando não dá para simular', () => {
  assert.deepEqual(simular(entrada({ rendaMensal: 0 }), HOJE), { ok: false, motivo: 'renda' });
  assert.deepEqual(simular(entrada({ nascimento: nascido('10/12/2008') }), HOJE), { ok: false, motivo: 'menor-de-idade' });
  assert.deepEqual(simular(entrada({ nascimento: nascido('01/01/1945') }), HOJE), { ok: false, motivo: 'idade' });
  assert.ok(simular(entrada({ nascimento: nascido('09/12/2008') }), HOJE).ok, '18 anos hoje');
});

test('invariantes em todas as rendas: números redondos, entrada mínima e parcela dentro dos 30%', () => {
  for (const renda of [1500, 2160, 3000, 4500, 5000, 7000, 9600, 11_000, 13_000, 15_000, 40_000, 70_000, 120_000]) {
    for (const fgts of [0, 25_000, 400_000, 900_000]) {
      for (const tres of [true, false]) {
        const r = simular(entrada({ rendaMensal: renda, saldoFgts: fgts, tresAnosDeFgts: tres }), HOJE);
        assert.ok(r.ok);
        const caso = `renda ${renda}, FGTS ${fgts}, 3 anos ${tres}`;
        assert.equal(r.financiamento % 1000, 0, caso);
        assert.equal(r.valorDoImovel % 1000, 0, caso);
        assert.equal(r.entrada, r.valorDoImovel - r.financiamento, caso);
        assert.ok(r.financiamento <= r.valorDoImovel * COTA_DE_REFERENCIA + 1e-6, `${caso}: entrada abaixo de 20%`);
        assert.ok(r.primeiraParcela <= renda * 0.3 + 1, `${caso}: parcela acima de 30%`);
        assert.ok(r.ultimaParcela <= r.primeiraParcela, `${caso}: no SAC a parcela cai`);
        assert.ok(r.fgtsNaEntrada <= r.entrada && r.fgtsNaEntrada <= (tres ? fgts : 0), caso);
        if (r.linha.tetoDoImovel !== null) assert.ok(r.valorDoImovel <= r.linha.tetoDoImovel, `${caso}: passou do teto`);
        if (r.fgtsNaEntrada > 0) assert.ok(r.valorDoImovel <= TETO_DO_FGTS, `${caso}: FGTS acima do teto do FGTS`);
      }
    }
  }
});
