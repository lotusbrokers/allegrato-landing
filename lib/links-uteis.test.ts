import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lancamentosNosLinks } from './links-uteis';

const item = (name: string, neighborhood: string, city: string, href: string | null) => ({ name, neighborhood, city, href });

test('links úteis: lançamentos em ordem alfabética, sem contar acento nem maiúscula', () => {
  const nomes = lancamentosNosLinks([
    item('Vigóre', 'Colônia', 'Jundiaí', '/vigore'),
    item('OÁSIS', 'Medeiros', 'Jundiaí', '/oasis'),
    item('Odeon', 'Centro', 'Jundiaí', '/odeon'),
    item('Allegrato', 'Medeiros', 'Jundiaí', '/allegrato'),
  ]).map((l) => l.nome);
  assert.deepEqual(nomes, ['Allegrato', 'OÁSIS', 'Odeon', 'Vigóre']);
});

test('links úteis: em Jundiaí só o bairro; fora dela, a cidade junto', () => {
  const lugar = (neighborhood: string, city: string) => lancamentosNosLinks([item('X', neighborhood, city, '/x')])[0].lugar;
  assert.equal(lugar('Medeiros', 'Jundiaí'), 'Medeiros');
  assert.equal(lugar('Guacuri', 'Itupeva'), 'Guacuri · Itupeva');
  assert.equal(lugar('', 'Jundiaí'), 'Jundiaí');
});

test('links úteis: lançamento sem página fica fora da lista', () => {
  assert.deepEqual(lancamentosNosLinks([item('Sem página', 'Centro', 'Jundiaí', null)]), []);
});
