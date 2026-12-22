import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { conteudoDaConstrutora, slugsComConteudo } from './construtoras-conteudo.ts';
import { slugify } from './landings.ts';
import { bairroSlugsIndexaveis } from './bairros.ts';

/**
 * O conteúdo é escrito à mão, então os erros possíveis são de digitação: um
 * slug que não corresponde a construtora nenhuma (a seção nunca aparece) e um
 * caminho de logo que não existe em public/ (imagem quebrada na página).
 */

test('construtora sem conteúdo devolve null, e a seção some', () => {
  assert.equal(conteudoDaConstrutora('nao-cadastrada'), null);
});

test('toda imagem declarada existe em public/', () => {
  // logoNegativo entra junto porque é ele que a página mostra: um caminho
  // errado ali quebra a imagem no hero, não num canto qualquer.
  for (const slug of slugsComConteudo()) {
    const c = conteudoDaConstrutora(slug)!;
    for (const campo of ['logo', 'logoNegativo', 'banner'] as const) {
      const caminho = c[campo];
      if (!caminho) continue;
      assert.ok(caminho.startsWith('/'), `${slug}.${campo}: o caminho precisa começar com / (veio "${caminho}")`);
      assert.ok(
        existsSync(join(process.cwd(), 'public', caminho)),
        `${slug}.${campo}: declara "${caminho}", que não existe em public/`
      );
    }
  }
});

test('o slug do conteúdo é um slug de verdade — o mesmo que a URL usa', () => {
  for (const slug of slugsComConteudo()) {
    assert.equal(slugify(slug), slug, `"${slug}" não é um slug válido; a seção nunca casaria com a página`);
  }
});

test('nenhum conteúdo entra sem parágrafo — seção vazia é pior que seção ausente', () => {
  for (const slug of slugsComConteudo()) {
    const c = conteudoDaConstrutora(slug)!;
    assert.ok(c.paragrafos.length > 0, `${slug} não tem parágrafo nenhum`);
    for (const p of c.paragrafos) assert.notEqual(p.trim(), '', `${slug} tem parágrafo vazio`);
  }
});

test('o texto da Santa Angela chegou inteiro', () => {
  const c = conteudoDaConstrutora('santa-angela')!;
  assert.ok(c.paragrafos[0].includes('mais de 40 anos'));
  assert.ok(c.paragrafos[1].includes('1984'));
  assert.deepEqual(
    c.numeros?.map((n) => n.valor),
    ['59', '10.990', '+850 mil']
  );
  assert.equal(c.paragrafosFinais?.length, 2);
});

test('a busca ignora hifens: mudar a grafia no dash não apaga a seção', () => {
  // "FA Oliva" e "F. A. Oliva" são a mesma empresa e geram slugs diferentes.
  // Foi exatamente assim que a seção dela ficou publicada vazia: o conteúdo
  // estava escrito como "f-a-oliva" e a página pedia "fa-oliva".
  const conteudo = conteudoDaConstrutora('fa-oliva');
  assert.ok(conteudo, 'fa-oliva precisa existir — é o slug que o dash gera hoje');
  assert.equal(conteudoDaConstrutora('f-a-oliva'), conteudo);
});

test('a VVC declara marca empilhada — sem isso o nome dela sai ilegível', () => {
  assert.equal(conteudoDaConstrutora('vvc-construtora')?.logoVertical, true);
});

test('os textos escritos pela Lotus têm de 250 a 350 palavras', () => {
  // Pedido de 09/12/2026: as três páginas tinham de 140 a 200 palavras, pouco
  // para aparecer no Google. Mexer no texto e sair da faixa quebra aqui.
  const palavras = (textos: readonly string[]) =>
    textos.join(' ').split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
  for (const slug of ['mrv', 'trend-canada', 'terria-incorporadora']) {
    const c = conteudoDaConstrutora(slug);
    assert.ok(c, `${slug} precisa ter texto`);
    const total = palavras([...c.paragrafos, ...(c.paragrafosFinais ?? [])]);
    assert.ok(total >= 250 && total <= 350, `${slug}: ${total} palavras`);
  }
});

test('o "em Jundiaí" fala de Jundiaí, tem data e leva a um guia que o Google pode mostrar', () => {
  const comBloco = slugsComConteudo().filter((slug) => conteudoDaConstrutora(slug)!.emJundiai);
  for (const slug of ['emccamp', 'grupo-zarin', 'vic-engenharia']) assert.ok(comBloco.includes(slug), slug);
  for (const slug of comBloco) {
    const { paragrafos, guia } = conteudoDaConstrutora(slug)!.emJundiai!;
    const texto = paragrafos.join(' ');
    assert.match(texto, /Jundiaí/, slug);
    assert.match(texto, /\b20\d{2}\b/, `${slug}: a situação da obra muda; diga de quando é`);
    assert.doesNotMatch(texto, /R\$/, `${slug}: preço não entra`);
    assert.ok(bairroSlugsIndexaveis().includes(guia), `${slug}: guia "${guia}" não existe ou está fora do Google`);
  }
});
