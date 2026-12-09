import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nomeNaPagina } from './nome-do-condominio.ts';
import { tituloDoCondominio } from './metadados-condominio.ts';
import { slugCondominio } from './slug-condominio.ts';

test('o Duo aparece como "Duo Reserva do Japi", e o endereço continua o mesmo', () => {
  assert.equal(nomeNaPagina('Duo Japi'), 'Duo Reserva do Japi');
  assert.equal(nomeNaPagina('DUO  JAPI'), 'Duo Reserva do Japi', 'a chave é o slug, não a grafia');
  assert.equal(slugCondominio('Duo Japi'), 'duo-japi');
});

test('o título do Duo leva o nome novo e cabe em 65 caracteres', () => {
  const titulo = tituloDoCondominio(nomeNaPagina('Duo Japi'), 'Jundiaí');
  assert.ok(titulo.startsWith('Duo Reserva do Japi, Jundiaí'), titulo);
  assert.ok([...titulo].length <= 65, `${[...titulo].length}: ${titulo}`);
});

test('condomínio fora da lista fica com o nome da Dashboard', () => {
  assert.equal(nomeNaPagina('Vista Park Portaria I'), 'Vista Park Portaria I');
  assert.equal(nomeNaPagina('Duo'), 'Duo');
});
