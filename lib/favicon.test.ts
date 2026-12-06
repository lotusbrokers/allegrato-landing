import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ICONES_DO_SITE } from './site.ts';

// O favicon vale para o site todo e para o resultado da Pesquisa Google, que
// pede imagem quadrada, de preferência maior que 48 px, num endereço estável.
// Estes testes pegam arquivo declarado que sumiu ou mudou de tamanho e ícone
// declarado em dobro. Os arquivos saem de scripts/gerar-favicons.mjs.

const emPublic = (url: string) => new URL(`../public${url}`, import.meta.url);

/** Largura, altura e tipo de cor (2 = RGB sem transparência), do cabeçalho do PNG. */
function cabecalhoPng(dados: Buffer) {
  const assinatura = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(dados.subarray(0, 8).equals(assinatura), 'não é PNG');
  return { largura: dados.readUInt32BE(16), altura: dados.readUInt32BE(20), tipoDeCor: dados[25] };
}

test('cada PNG declarado existe, é quadrado, maior que 48 px e do tamanho declarado', () => {
  for (const icone of [...ICONES_DO_SITE.icon, ICONES_DO_SITE.apple]) {
    assert.ok(existsSync(emPublic(icone.url)), `${icone.url} não existe em public/`);
    const { largura, altura } = cabecalhoPng(readFileSync(emPublic(icone.url)));
    assert.equal(`${largura}x${altura}`, icone.sizes, icone.url);
    assert.equal(largura, altura, `${icone.url} não é quadrado`);
    assert.ok(largura > 48, `${icone.url} tem ${largura} px`);
  }
});

test('o favicon.ico traz 16, 32 e 48 px, cada um um PNG do tamanho anunciado', () => {
  const ico = readFileSync(emPublic(ICONES_DO_SITE.shortcut));
  assert.equal(ico.readUInt16LE(2), 1, 'tipo 1 = ícone');
  const tamanhos: number[] = [];
  for (let i = 0; i < ico.readUInt16LE(4); i++) {
    const entrada = 6 + i * 16;
    const lado = ico[entrada] || 256;
    const inicio = ico.readUInt32LE(entrada + 12);
    const { largura, altura } = cabecalhoPng(ico.subarray(inicio, inicio + ico.readUInt32LE(entrada + 8)));
    assert.equal(`${largura}x${altura}`, `${lado}x${lado}`);
    tamanhos.push(lado);
  }
  assert.deepEqual(tamanhos, [16, 32, 48]);
});

test('o ícone da Apple não tem transparência, que o iOS pintaria de preto', () => {
  const { tipoDeCor } = cabecalhoPng(readFileSync(emPublic(ICONES_DO_SITE.apple.url)));
  assert.equal(tipoDeCor, 2);
});

test('nenhum ícone pela convenção de arquivos do Next em app/, que duplicaria a declaração', () => {
  const pelaConvencao = readdirSync(new URL('../app', import.meta.url)).filter((f) =>
    /^(favicon\.ico|icon\d*\.|apple-icon\d*\.)/.test(f),
  );
  assert.deepEqual(pelaConvencao, []);
});
