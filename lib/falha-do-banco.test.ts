import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { deveLancarFalhaDoBanco, tratarFalhaDoBanco } from './falha-do-banco.ts';

test('no servidor de produção a falha do banco lança: a página ISR fica com a versão anterior', () => {
  assert.equal(deveLancarFalhaDoBanco({ NODE_ENV: 'production' }), true);
  assert.equal(deveLancarFalhaDoBanco({ NODE_ENV: 'production', NEXT_PHASE: 'phase-production-server' }), true);
});

test('no next build a falha segue com o fallback: não há versão anterior, e o build sem banco passa', () => {
  assert.equal(deveLancarFalhaDoBanco({ NODE_ENV: 'production', NEXT_PHASE: 'phase-production-build' }), false);
});

test('no next dev e nos testes a falha segue com o fallback', () => {
  assert.equal(deveLancarFalhaDoBanco({ NODE_ENV: 'development', NEXT_PHASE: 'phase-development-server' }), false);
  assert.equal(deveLancarFalhaDoBanco({ NODE_ENV: 'test' }), false);
  assert.equal(deveLancarFalhaDoBanco({}), false);
});

test('tratarFalhaDoBanco lança em produção, com o erro original na causa, e fora dela devolve o fallback', (t) => {
  const erro = { message: 'fetch failed' };
  assert.throws(
    () => tratarFalhaDoBanco('getCondominio', erro, null, { NODE_ENV: 'production' }),
    (e: unknown) =>
      e instanceof Error && e.message === '[getCondominio] erro Supabase: fetch failed' && e.cause === erro,
  );

  const log = t.mock.method(console, 'error', () => {});
  assert.equal(tratarFalhaDoBanco('getCondominio', erro, null, { NODE_ENV: 'development' }), null);
  assert.deepEqual(
    tratarFalhaDoBanco('getCondominiosCards', erro, [], { NODE_ENV: 'production', NEXT_PHASE: 'phase-production-build' }),
    [],
  );
  assert.equal(log.mock.callCount(), 2);
});

function fontes(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return fontes(caminho);
    return /\.tsx?$/.test(nome) && !/\.test\.tsx?$/.test(nome) ? [caminho] : [];
  });
}

/** Leituras que, com o Supabase fora, lançam em produção (lib/lancamentos.ts, lib/condominios.ts e lib/imoveis.ts). */
const LEITURAS_QUE_LANCAM = new Set([
  'getLancamentos',
  'getLancamentosList',
  'getLancamentosRows',
  'blocoOutrosLancamentos',
  'getCondominio',
  'getCondominioIds',
  'getCondominioSlugs',
  'getCondominioPorSlug',
  'getPrincipalDoRepetido',
  'getCondominiosCards',
  'getImoveisDoCondominio',
  'getImoveisBusca',
  'getImoveisPorBairro',
  'getImovelCodigos',
  'getImovelCodigosComData',
  'getImoveisCards',
]);

/**
 * Montados a cada visita, sem versão anterior no cache para o Next servir: neles
 * o .catch é o certo, porque sem ele a queda do banco vira página de erro.
 */
const MONTADOS_A_CADA_VISITA = new Set([
  'app/lotus-favoritos/page.tsx',
  'app/[cliente]/[token]/page.tsx',
  'app/area-do-corretor/(logada)/clientes/acoes.ts',
]);

const caminhoNoRepositorio = (arquivo: string) => relative(process.cwd(), arquivo).replaceAll('\\', '/');

/** A leitura em que começa `leitura(...).then(...).catch(...)`, descendo pelos `.then`; ou null. */
function leituraNaOrigem(expressao: ts.Expression): string | null {
  let atual = expressao;
  while (
    ts.isCallExpression(atual) &&
    ts.isPropertyAccessExpression(atual.expression) &&
    atual.expression.name.text === 'then'
  ) {
    atual = atual.expression.expression;
  }
  if (ts.isCallExpression(atual) && ts.isIdentifier(atual.expression)) {
    const nome = atual.expression.text;
    return LEITURAS_QUE_LANCAM.has(nome) ? nome : null;
  }
  return null;
}

/** Cada `.catch` do arquivo pendurado numa dessas leituras, como "arquivo: leitura". */
function catchesNasLeituras(arquivo: string): string[] {
  const codigo = readFileSync(arquivo, 'utf8');
  // Atalho: só monta a árvore de quem cita alguma das leituras.
  if (![...LEITURAS_QUE_LANCAM].some((nome) => codigo.includes(nome))) return [];
  const fonte = ts.createSourceFile(arquivo, codigo, ts.ScriptTarget.Latest, true);
  const achados: string[] = [];
  const visitar = (no: ts.Node): void => {
    if (ts.isCallExpression(no) && ts.isPropertyAccessExpression(no.expression) && no.expression.name.text === 'catch') {
      const leitura = leituraNaOrigem(no.expression.expression);
      if (leitura) achados.push(`${caminhoNoRepositorio(arquivo)}: ${leitura}`);
    }
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return achados;
}

/**
 * Até 21/12/2026, quem lia lançamentos, condomínios e imóveis numa página engolia
 * a falha com `.catch(() => [])` (home, sitemap, guia de bairro, artigo,
 * condomínio e o bloco "Outros lançamentos"): a página com ISR saía sem os dados
 * do banco e ficava 1 h assim no cache. Agora essas leituras lançam em produção,
 * e quem chama deixa o erro subir; ver lib/falha-do-banco.ts.
 */
test('nenhuma página guardada em cache engole com .catch a falha do banco', () => {
  const problemas = ['app', 'components', 'lib']
    .flatMap((dir) => fontes(join(process.cwd(), dir)))
    .filter((arquivo) => !MONTADOS_A_CADA_VISITA.has(caminhoNoRepositorio(arquivo)))
    .flatMap(catchesNasLeituras);
  assert.deepEqual(problemas, [], 'deixe o erro subir: o Next segue servindo a versão anterior da página');
});
