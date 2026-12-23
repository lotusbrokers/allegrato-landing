import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loteamentos } from './loteamentos.ts';

// Metragens como estavam na vitrine em 23/12/2026.
const VITRINE = [
  { href: '/lago-samambaia', specs: 'Lotes a partir de 500 m²' },
  { href: '/reserva-di-medeiros', specs: '43,78 m² a 46,14' },
  { href: '/reserva-dos-lagos', specs: 'Lotes a partir de 150 m² · 157 lotes' },
  { href: '/vigore', specs: '2 dorms · 53–54 m² · com ou sem vaga' },
  { href: '/best-view-residence', specs: '2 vagas por unidade' },
  { href: '/reserva-castanheira', specs: 'Lotes a partir de 250 m²' },
  { href: '/vistta-castanho', specs: 'Loteamento fechado' },
  { href: '/vinhas-da-invernada', specs: 'Loteamento · 40 vinhas privativas de 20.022 a 33.471 m²' },
  { href: '/auten-jundiai', specs: '' },
];

const enderecos = (primeiro: string[], lista: { href: string | null; specs: string }[] = VITRINE) =>
  loteamentos(lista, primeiro).map((l) => l.href);

test('traz os lançamentos de lote e deixa os prédios de fora, na ordem da vitrine', () => {
  assert.deepEqual(enderecos([]), ['/lago-samambaia', '/reserva-dos-lagos', '/reserva-castanheira', '/vistta-castanho', '/vinhas-da-invernada']);
});

test('os destacados pelo artigo abrem a lista, na ordem pedida', () => {
  assert.deepEqual(enderecos(['/reserva-castanheira', '/reserva-dos-lagos']), [
    '/reserva-castanheira',
    '/reserva-dos-lagos',
    '/lago-samambaia',
    '/vistta-castanho',
    '/vinhas-da-invernada',
  ]);
});

test('destacado que saiu da vitrine não volta, e lançamento sem página não vira cartão', () => {
  assert.deepEqual(enderecos(['/portal-dos-lagos'], [{ href: null, specs: 'Lotes de 420 a 908 m²' }, VITRINE[0]]), ['/lago-samambaia']);
});
