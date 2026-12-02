import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CIDADES_ATENDIDAS, listaEmTexto } from './site.ts';
import { FAQ } from './faq.ts';

// Decisão da Lotus de 02/12/2026: as 16 cidades da home são também as do
// areaServed e da resposta do FAQ. Estes testes impedem que uma das fontes
// volte a divergir das outras, como entre 13/11 e 02/12.

test('são as 16 cidades, com Jundiaí e Itupeva primeiro', () => {
  assert.equal(CIDADES_ATENDIDAS.length, 16);
  assert.deepEqual(CIDADES_ATENDIDAS.slice(0, 2), ['Jundiaí', 'Itupeva']);
  assert.equal(new Set(CIDADES_ATENDIDAS).size, 16, 'sem cidade repetida');
});

test('a resposta "Em quais cidades a Lotus atua?" cita as 16', () => {
  const resposta = FAQ.find((f) => f.id === 2);
  assert.equal(resposta?.q, 'Em quais cidades a Lotus atua?');
  for (const cidade of CIDADES_ATENDIDAS) assert.ok(resposta?.a.includes(cidade), `falta ${cidade}`);
});

test('as landings em HTML declaram as mesmas 16 no areaServed do corretor', () => {
  for (const arq of ['public/lago-samambaia/index.html', 'public/villaggio-engordadouro/index.html']) {
    const html = readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');
    const blocos = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const areas = blocos.map((b) => b?.broker?.areaServed).filter(Boolean);
    assert.ok(areas.length > 0, `${arq} sem areaServed`);
    for (const area of areas) assert.deepEqual(area, [...CIDADES_ATENDIDAS], arq);
  }
});

test('listaEmTexto: "A", "A e B", "A, B e C"', () => {
  assert.equal(listaEmTexto(['A']), 'A');
  assert.equal(listaEmTexto(['A', 'B']), 'A e B');
  assert.equal(listaEmTexto(['A', 'B', 'C']), 'A, B e C');
});
