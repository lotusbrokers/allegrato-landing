import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { SIMULADORES, SIMULADORES_CONFERIDOS_EM } from './simuladores.ts';

// Domínio oficial de cada banco: link para correspondente ou comparador não entra.
const DOMINIO_DO_BANCO: Record<string, RegExp> = {
  Caixa: /(^|\.)caixa\.gov\.br$/,
  'Banco do Brasil': /(^|\.)bb\.com\.br$/,
  Itaú: /(^|\.)itau\.com\.br$/,
  Bradesco: /(^|\.)bradesco$/,
  Santander: /(^|\.)santander\.com\.br$/,
};

test('cada simulador aponta para o site do próprio banco, em https', () => {
  for (const s of SIMULADORES) {
    const url = new URL(s.url);
    assert.equal(url.protocol, 'https:', s.banco);
    assert.match(url.hostname, DOMINIO_DO_BANCO[s.banco] ?? /^$/, `${s.banco}: ${url.hostname} não é domínio do banco`);
  }
});

// Sem viewBox o <img> corta o SVG em vez de escalar; e a proporção declarada
// é a que a página usa para equilibrar o tamanho dos logos.
test('todo banco tem logo SVG em public/, com viewBox e a proporção declarada', () => {
  for (const s of SIMULADORES) {
    const arquivo = join(process.cwd(), 'public', s.logo.src);
    assert.ok(existsSync(arquivo), `${s.banco}: ${s.logo.src} não existe em public/`);
    const raiz = readFileSync(arquivo, 'utf8').match(/<svg[\s\S]*?>/)?.[0] ?? '';
    const vb = raiz.match(/viewBox="([^"]+)"/)?.[1]?.trim().split(/[\s,]+/).map(Number);
    assert.ok(vb && vb.length === 4, `${s.banco}: o SVG precisa de viewBox`);
    const real = vb[2] / vb[3];
    assert.ok(Math.abs(real - s.logo.proporcao) < 0.02, `${s.banco}: proporção ${s.logo.proporcao}, mas o viewBox dá ${real.toFixed(2)}`);
  }
});

test('os cinco bancos aparecem uma vez cada, e a conferência tem data', () => {
  assert.deepEqual(SIMULADORES.map((s) => s.banco).sort(), ['Banco do Brasil', 'Bradesco', 'Caixa', 'Itaú', 'Santander']);
  assert.ok(!Number.isNaN(Date.parse(SIMULADORES_CONFERIDOS_EM)));
});
