import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { buscarIncc, resumirIncc } from './incc.ts';

/** Os 12 meses da série 7456 de dez/2025 a nov/2026, como o Banco Central devolveu em 21/12/2026. */
const DOZE_MESES = [
  ['01/12/2025', '0.21'],
  ['01/01/2026', '0.63'],
  ['01/02/2026', '0.34'],
  ['01/03/2026', '0.36'],
  ['01/04/2026', '1.04'],
  ['01/05/2026', '0.77'],
  ['01/06/2026', '0.85'],
  ['01/07/2026', '0.62'],
  ['01/08/2026', '0.85'],
  ['01/09/2026', '0.25'],
  ['01/10/2026', '0.35'],
  ['01/11/2026', '0.30'],
].map(([data, valor]) => ({ data, valor }));

test('resumirIncc compõe os 12 meses e guarda o último', () => {
  assert.deepEqual(resumirIncc(DOZE_MESES), { mes: '2026-11', variacaoDoMes: 0.3, acumulado12Meses: 6.77 });
});

test('resumirIncc usa só os 12 últimos pontos', () => {
  const comUmAMais = [{ data: '01/11/2025', valor: '9.99' }, ...DOZE_MESES];
  assert.equal(resumirIncc(comUmAMais)?.acumulado12Meses, 6.77);
});

test('resumirIncc recusa resposta incompleta ou fora do formato', () => {
  assert.equal(resumirIncc(DOZE_MESES.slice(1)), null);
  assert.equal(resumirIncc({ erro: 'série não encontrada' }), null);
  assert.equal(resumirIncc(null), null);
  const comValorVazio = DOZE_MESES.map((p, i) => (i === 5 ? { ...p, valor: '' } : p));
  assert.equal(resumirIncc(comValorVazio), null);
  const comDataEmOutroFormato = DOZE_MESES.map((p, i) => (i === 5 ? { ...p, data: '2026-06-01' } : p));
  assert.equal(resumirIncc(comDataEmOutroFormato), null);
});

const fetchOriginal = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = fetchOriginal;
});

test('buscarIncc devolve null com o Banco Central fora, sem derrubar a página', async (t) => {
  t.mock.method(console, 'warn', () => {});
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed');
  };
  assert.equal(await buscarIncc(), null);
  globalThis.fetch = async () => new Response('erro', { status: 503 });
  assert.equal(await buscarIncc(), null);
});

test('buscarIncc resume a resposta da série 7456', async () => {
  let pedido = '';
  globalThis.fetch = async (url) => {
    pedido = String(url);
    return Response.json(DOZE_MESES);
  };
  assert.equal((await buscarIncc())?.acumulado12Meses, 6.77);
  assert.match(pedido, /bcdata\.sgs\.7456\/dados\/ultimos\/12/);
});
