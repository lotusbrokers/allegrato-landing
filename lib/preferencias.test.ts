// Favoritos no navegador: só são gravados depois da resposta ao banner de
// cookies ou do cadastro, e nada se perde enquanto ela não vem.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSENT_EVENT } from './consent.ts';
import { esquecerConta, guardarFavoritos, lembrarConta, lerFavoritos, temConta } from './preferencias.ts';

const CHAVE = 'lotus_favoritos_v1';
let guardado: Record<string, string>;
let bloqueado: boolean;

const pagina = Object.assign(new EventTarget(), {
  localStorage: {
    getItem: (chave: string) => guardado[chave] ?? null,
    setItem: (chave: string, valor: string) => {
      if (bloqueado) throw new Error('QuotaExceededError');
      guardado[chave] = valor;
    },
  },
});
const documento = { cookie: '' };
Object.assign(globalThis, { window: pagina, document: documento });

const responderBanner = () => {
  documento.cookie = 'lotus_consent=essential';
  pagina.dispatchEvent(new Event(CONSENT_EVENT));
};

beforeEach(() => {
  guardado = {};
  bloqueado = false;
  // Grava o que um teste anterior deixou na memória do módulo e começa vazio.
  responderBanner();
  guardarFavoritos([]);
  guardado = {};
  documento.cookie = '';
});

test('sem resposta ao banner fica na memória; com a resposta, é gravado', () => {
  guardarFavoritos(['AP0683']);
  guardarFavoritos(['AP0683', 'CA0056']);
  assert.deepEqual(lerFavoritos(), ['AP0683', 'CA0056']);
  assert.equal(guardado[CHAVE], undefined);

  responderBanner();
  assert.deepEqual(JSON.parse(guardado[CHAVE]), ['AP0683', 'CA0056']);
  assert.deepEqual(lerFavoritos(), ['AP0683', 'CA0056']);
});

test('quem se cadastrou não espera o banner, e ao sair a lista some do navegador', () => {
  lembrarConta(['AP0683']);
  assert.ok(temConta());
  assert.deepEqual(JSON.parse(guardado[CHAVE]), ['AP0683']);

  esquecerConta();
  assert.ok(!temConta());
  assert.deepEqual(JSON.parse(guardado[CHAVE]), []);
});

test('armazenamento bloqueado ou corrompido não quebra a página', () => {
  guardado[CHAVE] = '{quebrado';
  assert.deepEqual(lerFavoritos(), []);
  guardado[CHAVE] = '"AP0683"';
  assert.deepEqual(lerFavoritos(), []);

  documento.cookie = 'lotus_consent=all';
  bloqueado = true;
  guardarFavoritos(['AP0683']);
  assert.deepEqual(lerFavoritos(), ['AP0683']);
});
