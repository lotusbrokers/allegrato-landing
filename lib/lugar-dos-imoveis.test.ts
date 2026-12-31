import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { guardarLugar, lugarGuardado } from './lugar-dos-imoveis.ts';

const lugar = { condominio_id: '3f0c2c1e-0000-4000-8000-000000000001', bairro: 'Jardim Ermida II', cidade: 'Jundiaí' };

async function comPasta(testar: (pasta: string) => Promise<void>): Promise<void> {
  const raiz = await mkdtemp(join(tmpdir(), 'lugar-dos-imoveis-'));
  try {
    // A pasta ainda não existe no primeiro imóvel: quem guarda é que a cria.
    await testar(join(raiz, 'imoveis'));
  } finally {
    await rm(raiz, { recursive: true, force: true });
  }
}

test('guarda só o condomínio, o bairro e a cidade, e lê de volta', () =>
  comPasta(async (pasta) => {
    const cadastro = { ...lugar, valor_venda: 765000 };
    await guardarLugar('CA0064', cadastro, pasta);
    assert.deepEqual(await lugarGuardado('CA0064', pasta), lugar);
  }));

test('mudou o cadastro, vale o último', () =>
  comPasta(async (pasta) => {
    await guardarLugar('AP0685', lugar, pasta);
    await guardarLugar('AP0685', { ...lugar, condominio_id: null, bairro: 'Eloy Chaves' }, pasta);
    assert.deepEqual(await lugarGuardado('AP0685', pasta), { condominio_id: null, bairro: 'Eloy Chaves', cidade: 'Jundiaí' });
  }));

test('imóvel nunca guardado, arquivo ilegível e site sem volume devolvem null', () =>
  comPasta(async (pasta) => {
    assert.equal(await lugarGuardado('AP0001', pasta), null);
    await guardarLugar('AP0002', lugar, pasta);
    await writeFile(join(pasta, 'AP0002.json'), '{"bairro":');
    assert.equal(await lugarGuardado('AP0002', pasta), null);
    await guardarLugar('AP0003', lugar, null);
    assert.equal(await lugarGuardado('AP0003', null), null);
  }));

test('código fora do formato não vira nome de arquivo', () =>
  comPasta(async (pasta) => {
    await guardarLugar('AP0001', lugar, pasta);
    for (const codigo of ['../AP0001', '..', 'a/b', 'AP0001.json', '', 'A'.repeat(40)]) {
      await guardarLugar(codigo, lugar, pasta);
      assert.equal(await lugarGuardado(codigo, pasta), null, codigo);
    }
    assert.deepEqual(await readdir(pasta), ['AP0001.json']);
  }));
