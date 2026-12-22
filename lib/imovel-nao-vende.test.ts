import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leadDoDiagnostico, mensagemParaALia, type ImovelParado } from './imovel-nao-vende.ts';

const IMOVEL: ImovelParado = { nome: 'Ana', tipo: 'Apartamento', bairro: 'Eloy Chaves', tempoAVenda: 'De 3 a 6 meses' };

test('o lead diz do que se trata e leva o que a pessoa contou', () => {
  assert.deepEqual(leadDoDiagnostico(IMOVEL), {
    interest: 'Diagnóstico de imóvel que não vende em Eloy Chaves',
    detalhes: ['Tipo: Apartamento', 'Bairro: Eloy Chaves', 'Tempo à venda: De 3 a 6 meses'],
  });
});

test('sem bairro, nem o lead nem a mensagem ficam com um campo vazio', () => {
  const semBairro = { ...IMOVEL, bairro: '' };
  assert.deepEqual(leadDoDiagnostico(semBairro), {
    interest: 'Diagnóstico de imóvel que não vende',
    detalhes: ['Tipo: Apartamento', 'Tempo à venda: De 3 a 6 meses'],
  });
  assert.doesNotMatch(mensagemParaALia(semBairro, null), /Bairro/);
});

test('a mensagem do WhatsApp apresenta a pessoa e o imóvel', () => {
  assert.equal(
    mensagemParaALia(IMOVEL, null),
    'Olá, Lia! Meu nome é Ana e quero o diagnóstico gratuito do meu imóvel. ' +
      'Tipo: Apartamento. Bairro: Eloy Chaves. Tempo à venda: De 3 a 6 meses.',
  );
});

test('quem chegou pelo link de um corretor leva o código que a Lia procura', () => {
  assert.match(mensagemParaALia(IMOVEL, 'k7m2qx'), /\(código do corretor: k7m2qx\)\.$/);
});
