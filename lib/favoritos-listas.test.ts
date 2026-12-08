// Opiniões nas listas de favoritos: notas, votos e comentários, o convite de quem
// compartilha, e o que cada lado consegue ver e mudar.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarCofre } from './favoritos/cofre.ts';
import { criarContas } from './favoritos/contas.ts';
import { criarListas, MAXIMO_DE_CONVIDADOS } from './favoritos/listas.ts';
import {
  comOrdem,
  comResposta,
  lerConvite,
  lerNome,
  linkDaLista,
  MAXIMO_DE_FAVORITOS,
  MAXIMO_DO_COMENTARIO,
  mediaDasNotas,
  opiniaoPorEscrito,
  resumoDaOpiniao,
} from './favoritos/regras.ts';

/* ---------------------------------- regras ------------------------------ */

test('a ordem nova não tira nem põe imóvel', () => {
  assert.deepEqual(comOrdem(['AP1', 'AP2', 'AP3'], ['AP3', 'AP1', 'AP2']), ['AP3', 'AP1', 'AP2']);
  // AP3 foi salvo em outro aparelho; AP9 já não está na lista.
  assert.deepEqual(comOrdem(['AP1', 'AP2', 'AP3'], ['AP9', 'AP2', 'AP1']), ['AP2', 'AP1', 'AP3']);
});

test('cada toque muda só o que veio, e null apaga', () => {
  const uma = comResposta(undefined, { notas: { valor: 4 } });
  const duas = comResposta(comResposta(uma, { notas: { planta: 0 } }), { gostou: true });
  assert.deepEqual(duas, { gostou: true, notas: { valor: 4, planta: 0 } });
  assert.deepEqual(comResposta(duas, { notas: { valor: null } }), { gostou: true, notas: { planta: 0 } });
  assert.deepEqual(comResposta({ gostou: false }, { gostou: null }), {});
  assert.deepEqual(comResposta({ comentario: 'Longe' }, { comentario: ' ' }), {});
});

test('resposta de fora: só nota da escala, voto e comentário curto', () => {
  for (const lixo of [undefined, null, 'oi', 7, [], { notas: 'x' }, { gostou: 'sim', comentario: 7, outra: 1 }]) {
    assert.deepEqual(comResposta(undefined, lixo), {}, JSON.stringify(lixo));
  }
  assert.deepEqual(comResposta(undefined, { notas: { valor: 6, planta: -1, localizacao: 2.5, oportunidade: '3', outra: 3 } }), {});
  assert.equal(comResposta(undefined, { comentario: 'a'.repeat(5000) }).comentario?.length, MAXIMO_DO_COMENTARIO);
});

test('média só dos tópicos com nota, e o veredito em poucas letras', () => {
  assert.equal(mediaDasNotas(), null);
  assert.equal(mediaDasNotas({ notas: { valor: 4, planta: 5, oportunidade: 4 } }), 4.3);
  assert.equal(mediaDasNotas({ notas: { valor: 0 } }), 0);
  assert.equal(resumoDaOpiniao({ gostou: true, notas: { valor: 4 } }), '👍 4,0');
  assert.equal(resumoDaOpiniao({ gostou: false }), '👎');
  assert.equal(resumoDaOpiniao({ comentario: 'Longe' }), '');
});

test('a opinião na mensagem do WhatsApp vai em palavras', () => {
  assert.equal(opiniaoPorEscrito({ gostou: true, notas: { valor: 4 }, comentario: 'Boa varanda' }), 'Gostei · Nota 4,0 de 5\nBoa varanda');
  assert.equal(opiniaoPorEscrito({ gostou: false }), 'Não gostei');
  assert.equal(opiniaoPorEscrito({ notas: { planta: 5 } }), 'Nota 5,0 de 5');
  assert.equal(opiniaoPorEscrito({ comentario: 'Longe' }), 'Longe');
  assert.equal(opiniaoPorEscrito(), '');
});

test('nome do convidado: só letras, porque aparece na tela de outra pessoa', () => {
  assert.equal(lerNome('  Ana   Lúcia '), 'Ana Lúcia');
  assert.equal(lerNome("D'Ávila-Sá"), "D'Ávila-Sá");
  for (const errado of ['', ' ', '-', 'http://golpe.com', 'Ana <b>', 'a'.repeat(41), 7, null]) assert.equal(lerNome(errado), '', String(errado));
});

test('o convite do link só vale no formato certo', () => {
  const convite = '0123456789abcdef01234567';
  assert.equal(linkDaLista(['AP1'], convite), `https://www.lotusbrokers.com.br/lotus-favoritos?lista=AP1&convite=${convite}`);
  assert.equal(lerConvite(convite), convite);
  for (const errado of ['', '..', '../segredo', convite.toUpperCase(), `${convite}0`, [convite], undefined]) assert.equal(lerConvite(errado), '', String(errado));
});

/* ---------------------------------- listas ------------------------------ */

const pastas: string[] = [];
after(() => Promise.all(pastas.map((p) => rm(p, { recursive: true, force: true }))));

/** Uma pasta nova, com a lista de uma conta e o convite dela. */
async function novaLista() {
  const pasta = await mkdtemp(join(tmpdir(), 'favoritos-listas-'));
  pastas.push(pasta);
  const listas = criarListas(criarCofre(pasta));
  const { convite } = await listas.doDono('conta-do-dono');
  return { pasta, listas, convite };
}

test('o convidado se apresenta e responde, e o dono vê de quem é cada resposta', async () => {
  const { listas, convite } = await novaLista();
  assert.equal(await listas.responderComoConvidado(convite, 'chave-da-ana', 'AP1', { gostou: true }), false, 'antes de dizer o nome');

  assert.equal(await listas.entrar(convite, 'chave-da-ana', 'Ana'), true);
  assert.equal(await listas.entrar(convite, 'chave-do-joao', 'João'), true);
  await listas.responderComoConvidado(convite, 'chave-da-ana', 'AP1', { gostou: true });
  await listas.responderComoConvidado(convite, 'chave-da-ana', 'AP1', { notas: { valor: 4 } });
  await listas.responderComoConvidado(convite, 'chave-do-joao', 'AP2', { comentario: 'O quintal é ótimo.' });
  await listas.responderComoDono('conta-do-dono', 'AP1', { notas: { planta: 5 } });

  const lista = await listas.doDono('conta-do-dono');
  assert.equal(lista.convite, convite, 'o convite não muda');
  assert.deepEqual(lista.minhas, { AP1: { notas: { planta: 5 } } });
  assert.deepEqual(
    lista.convidados.map(({ nome, opinioes }) => ({ nome, opinioes })),
    [
      { nome: 'Ana', opinioes: { AP1: { gostou: true, notas: { valor: 4 } } } },
      { nome: 'João', opinioes: { AP2: { comentario: 'O quintal é ótimo.' } } },
    ],
  );
});

test('quem tem o convite só vê o que ele mesmo respondeu', async () => {
  const { pasta, listas, convite } = await novaLista();
  await listas.responderComoDono('conta-do-dono', 'AP1', { notas: { valor: 1 } });
  await listas.entrar(convite, 'chave-da-ana', 'Ana');
  await listas.responderComoConvidado(convite, 'chave-da-ana', 'AP1', { gostou: false });

  assert.deepEqual(await listas.doConvidado(convite, 'chave-da-ana'), { nome: 'Ana', minhas: { AP1: { gostou: false } } });
  assert.deepEqual(await listas.doConvidado(convite, 'outra-chave'), { nome: '', minhas: {} });
  assert.deepEqual(await listas.doConvidado(convite, ''), { nome: '', minhas: {} });

  const guardado = await readFile(join(pasta, 'listas', `${convite}.json`), 'utf8');
  for (const segredo of ['conta-do-dono', 'chave-da-ana']) assert.ok(!guardado.includes(segredo), segredo);
});

test('convite que não existe ou mal formado não abre nem cria nada', async () => {
  const { pasta, listas, convite } = await novaLista();
  for (const errado of ['0'.repeat(24), '', '../segredo', `${convite}.json`]) {
    assert.equal(await listas.doConvidado(errado, 'chave'), null, errado);
    assert.equal(await listas.entrar(errado, 'chave', 'Ana'), false, errado);
  }
  assert.deepEqual(await readdir(join(pasta, 'listas')), [`${convite}.json`]);
});

test('apagar: o convidado sai, o dono tira alguém, e a conta leva a lista junto', async () => {
  const { pasta, listas, convite } = await novaLista();
  for (const nome of ['Ana', 'João']) await listas.entrar(convite, nome, nome);

  assert.equal(await listas.sair(convite, 'Ana'), true);
  const { convidados } = await listas.doDono('conta-do-dono');
  assert.deepEqual(convidados.map((c) => c.nome), ['João']);

  await listas.tirarConvidado('conta-do-dono', convidados[0].id);
  assert.deepEqual((await listas.doDono('conta-do-dono')).convidados, []);
  assert.equal(await listas.responderComoConvidado(convite, 'João', 'AP1', { gostou: true }), false, 'quem foi tirado não responde mais');

  await listas.apagar('conta-do-dono');
  assert.deepEqual(await readdir(join(pasta, 'listas')), []);
  assert.equal(await listas.doConvidado(convite, 'Ana'), null);
});

test('a lista tem teto de convidados e de respostas', async () => {
  const { listas, convite } = await novaLista();
  for (let i = 0; i < MAXIMO_DE_CONVIDADOS; i += 1) assert.equal(await listas.entrar(convite, `chave-${i}`, 'Ana'), true);
  assert.equal(await listas.entrar(convite, 'mais-uma', 'Ana'), false);
  assert.equal(await listas.entrar(convite, 'chave-0', 'Ana Lúcia'), true, 'quem já entrou pode trocar o nome');

  const respostas = Array.from({ length: MAXIMO_DE_FAVORITOS }, (_, i) => listas.responderComoConvidado(convite, 'chave-0', `AP${i}`, { gostou: true }));
  assert.ok((await Promise.all(respostas)).every(Boolean));
  assert.equal(await listas.responderComoConvidado(convite, 'chave-0', 'AP999', { gostou: true }), false);
  assert.equal(await listas.responderComoConvidado(convite, 'chave-0', 'AP0', { gostou: false }), true);
});

test('a ordem de preferência fica na conta', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'favoritos-ordem-'));
  pastas.push(pasta);
  const contas = criarContas(criarCofre(pasta));
  const entrada = await contas.cadastrar({
    email: 'maria@exemplo.com',
    telefone: '(11) 99999-9999',
    nascimento: '05/09/1985',
    senha: 'senha-da-maria',
    consentimento: true,
    codigos: ['AP1', 'AP2', 'AP3'],
  });
  const conta = await contas.daSessao(entrada?.sessao);
  await contas.ordenarFavoritos(conta!.id, ['AP3', 'AP1', 'AP2']);
  assert.deepEqual((await contas.daSessao(entrada?.sessao))?.favoritos, ['AP3', 'AP1', 'AP2']);
});
