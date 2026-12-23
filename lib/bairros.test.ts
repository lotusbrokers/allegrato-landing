import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BAIRROS, bairroNaFrase, bairroSlugsIndexaveis, guiaDoBairro, tituloDoGuia } from './bairros.ts';
import { imovelDoGuia } from './bairros-taxonomia.ts';

test('o guia do bairro confere o nome, o pertencimento e a cidade', () => {
  assert.equal(guiaDoBairro('Medeiros', 'Jundiaí')?.slug, 'medeiros');
  // Parte do bairro do guia, como o cadastro grava.
  assert.equal(guiaDoBairro('Bonfiglioli', 'Jundiaí')?.slug, 'vianelo-bonfiglioli');
  // Jardim Ermida I e II têm guia próprio desde 13/11/2026 (eram do Eloy Chaves).
  assert.equal(guiaDoBairro('Jardim Ermida II', 'Jundiaí')?.slug, 'jardim-ermida');
  assert.equal(guiaDoBairro('Vila Sereno', 'Jundiaí')?.slug, 'eloy-chaves');
  // Outra grafia do mesmo bairro (o Terrace Serra do Japi está gravado assim).
  assert.equal(guiaDoBairro('Jardim das Samambaias', 'Jundiaí')?.slug, 'jardim-samambaia');
  // Cidade sem acento também vale.
  assert.equal(guiaDoBairro('Recanto Quarto Centenário', 'Jundiai')?.slug, 'recanto-quarto-centenario');
  // Loteamentos do Anhangabaú e da Malota, como o cadastro dos condomínios grava.
  for (const b of ['Anhangabaú', 'Jardim Flórida', 'Vila Cacilda', 'Vila Japi II']) assert.equal(guiaDoBairro(b, 'Jundiaí')?.slug, 'anhangabau', b);
  assert.equal(guiaDoBairro('Chácara Malota', 'Jundiaí')?.slug, 'malota');
  // As fontes discordam sobre o Jardim Ana Maria (ver lib/bairros-taxonomia).
  assert.equal(guiaDoBairro('Jardim Ana Maria', 'Jundiaí'), null);
  assert.equal(guiaDoBairro('', 'Jundiaí'), null);
});

test('o Centro de Jundiaí e o de Itupeva não se misturam', () => {
  assert.equal(guiaDoBairro('Centro', 'Itupeva')?.slug, 'centro-itupeva');
  assert.equal(guiaDoBairro('Centro', 'Jundiaí')?.slug, 'centro-jundiai');
  assert.equal(guiaDoBairro('Centro', 'Vinhedo'), null);
  // Sem a cidade não dá para saber de qual é: não aponta para nenhum.
  assert.equal(guiaDoBairro('Centro'), null);
  assert.equal(guiaDoBairro('Medeiros')?.slug, 'medeiros');
});

test('imóvel sem cidade não entra em guia cujo nome se repete em outra cidade', () => {
  // Se um guia novo repetir um nome que já existe, a lista de
  // lib/bairros-taxonomia (NOMES_EM_MAIS_DE_UMA_CIDADE) precisa dele.
  const repetidos = BAIRROS.filter((b) => BAIRROS.some((o) => o.slug !== b.slug && o.nome === b.nome));
  assert.deepEqual(repetidos.map((b) => b.slug), ['centro-jundiai', 'centro-itupeva']);
  for (const guia of repetidos) {
    assert.equal(imovelDoGuia({ neighborhood: guia.nome, city: '' }, guia), false, guia.slug);
    assert.equal(imovelDoGuia({ neighborhood: guia.nome, city: guia.cidade }, guia), true, guia.slug);
  }
});

test('a página escreve "no Centro de Jundiaí", e não "em Centro, Jundiaí"', () => {
  assert.deepEqual(bairroNaFrase({ nome: 'Centro', cidade: 'Jundiaí' }), { nome: 'Centro de Jundiaí', em: 'no Centro de Jundiaí', emNaCidade: 'no Centro de Jundiaí' });
  assert.deepEqual(bairroNaFrase({ nome: 'Malota', cidade: 'Jundiaí' }), { nome: 'Malota', em: 'em Malota', emNaCidade: 'em Malota, Jundiaí' });
  assert.equal(tituloDoGuia({ nome: 'Centro', cidade: 'Jundiaí' }), 'Morar no Centro de Jundiaí: guia do bairro e imóveis | Lotus Brokers');
});

/**
 * A página monta o endereço, o título e o FAQ a partir do registro: um campo
 * esquecido some da tela sem erro nenhum. Os seis guias de 23/12/2026 foram
 * pedidos com pelo menos 500 palavras (tarefa 8 do roteiro de SEO).
 */
test('os guias de 23/12/2026 estão completos e publicados', () => {
  const palavras = (s: string) => s.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)).length;
  for (const slug of ['malota', 'anhangabau', 'centro-jundiai', 'jardim-messina', 'jardim-pacaembu', 'jardim-colonial']) {
    const b = BAIRROS.find((x) => x.slug === slug);
    assert.ok(b, `${slug}: sem registro em BAIRROS`);
    assert.ok(b.publicado, `${slug}: publicado continua false (noindex)`);
    assert.equal(b.stats.length, 4, slug);
    assert.deepEqual(b.guide.map((g) => g.num), ['1', '2', '3', '4', '5', '6'], slug);
    assert.ok(b.faq.length >= 4, slug);
    const total = palavras([b.tldr, ...b.guide.map((g) => g.text)].join(' '));
    assert.ok(total >= 500, `${slug}: ${total} palavras`);
    // A chamada é também a meta description: o Google corta perto de 160.
    assert.ok(b.tagline.length >= 110 && b.tagline.length <= 160, `${slug}: chamada com ${b.tagline.length} caracteres`);
  }
});

/**
 * O erro possível aqui é de digitação: um caminho de foto que não existe em
 * public/. Nada quebra — o hero simplesmente mostra imagem quebrada, e ninguém
 * fica sabendo até alguém abrir a página.
 *
 * `heroImg: ''` é válido e comum: o bairro cujo guia ainda não tem foto cai no
 * gradiente do template de propósito.
 */
test('toda foto de bairro declarada existe em public/', () => {
  for (const b of BAIRROS) {
    if (!b.heroImg) continue;
    assert.ok(b.heroImg.startsWith('/'), `${b.slug}: o caminho precisa começar com / (veio "${b.heroImg}")`);
    assert.ok(
      existsSync(join(process.cwd(), 'public', b.heroImg)),
      `${b.slug}: declara a foto "${b.heroImg}", que não existe em public/`
    );
  }
});

test('a foto de cada bairro é a do próprio bairro, e não a de outro', () => {
  // O arquivo tem 15 campos `heroImg` iguais e adjacentes; trocar um pelo do
  // vizinho é o engano fácil, e nenhum teste pegaria pelo caminho existir.
  for (const b of BAIRROS) {
    if (!b.heroImg.startsWith('/bairros/')) continue;
    assert.equal(
      b.heroImg,
      `/bairros/${b.slug}.jpg`,
      `${b.slug} aponta para "${b.heroImg}", que é de outro bairro`
    );
  }
});

/**
 * As landings apontam para o guia do bairro delas com o slug escrito à mão
 * (componente ou HTML em public/). Errar o slug não dá 404:
 * /lotus-bairro/<inexistente> responde 200, e o link vira página vazia para o
 * Google. Apontar para guia com `publicado: false` manda o visitante para uma
 * página noindex. Os dois casos só aparecem aqui.
 */
test('todo link fixo para guia de bairro aponta para um guia publicado', () => {
  const raiz = process.cwd();
  const arquivos = [
    ...readdirSync(join(raiz, 'components')).filter((n) => n.endsWith('.tsx')).map((n) => join(raiz, 'components', n)),
    ...readdirSync(join(raiz, 'public'), { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(raiz, 'public', e.name, 'index.html')))
      .map((e) => join(raiz, 'public', e.name, 'index.html')),
  ];
  const publicados = new Set(bairroSlugsIndexaveis());
  for (const arquivo of arquivos) {
    for (const [, slug] of readFileSync(arquivo, 'utf8').matchAll(/href="\/lotus-bairro\/([a-z0-9-]+)"/g)) {
      assert.ok(publicados.has(slug), `${arquivo} aponta para /lotus-bairro/${slug}, que não é um guia publicado`);
    }
  }
});

// Auditoria do site (13/11/2026): o título do Eloy Chaves tinha 71 caracteres.
test('o título de todo guia cabe em 70 caracteres e diz a cidade', () => {
  for (const b of BAIRROS) {
    const t = tituloDoGuia(b);
    assert.ok(t.length <= 70, `${b.slug}: "${t}" tem ${t.length} caracteres`);
    assert.ok(t.includes(b.cidade), `${b.slug}: "${t}" não diz a cidade`);
  }
  assert.equal(tituloDoGuia({ nome: 'Eloy Chaves', cidade: 'Jundiaí' }), 'Morar em Eloy Chaves, Jundiaí: guia do bairro | Lotus Brokers');
  assert.equal(tituloDoGuia({ nome: 'Medeiros', cidade: 'Jundiaí' }), 'Morar em Medeiros, Jundiaí: guia do bairro e imóveis | Lotus Brokers');
});
