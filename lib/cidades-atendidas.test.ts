import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CIDADES_ATENDIDAS, listaEmTexto } from './site.ts';
import { FAQ } from './faq.ts';
import { JSON_LD_IMOBILIARIA } from './json-ld-imobiliaria.ts';
import { LANDINGS_HTML } from './landings.ts';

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

test('o areaServed traz as mesmas 16, e nenhuma landing em HTML tem uma lista própria', () => {
  assert.deepEqual(JSON_LD_IMOBILIARIA.areaServed, [...CIDADES_ATENDIDAS]);
  for (const slug of LANDINGS_HTML) {
    const html = readFileSync(new URL(`../public/${slug}/index.html`, import.meta.url), 'utf8');
    assert.ok(!html.includes('areaServed'), `${slug}: a lista vem de lib/json-ld-imobiliaria.ts`);
  }
});

test('listaEmTexto: "A", "A e B", "A, B e C"', () => {
  assert.equal(listaEmTexto(['A']), 'A');
  assert.equal(listaEmTexto(['A', 'B']), 'A e B');
  assert.equal(listaEmTexto(['A', 'B', 'C']), 'A, B e C');
});
