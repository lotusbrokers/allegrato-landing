// Cadastro dos favoritos: regras dos campos, contas em arquivo, sessão, limite
// de tentativas e quando o cadastro fica ligado.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarLimite } from './favoritos/api.ts';
import { criarCofre } from './favoritos/cofre.ts';
import { criarContas, SESSAO_EM_SEGUNDOS, type DadosDoCadastro } from './favoritos/contas.ts';
import { pastaDasContas } from './favoritos/pasta.mjs';
import { comBarras, comMudanca, erroDaSenha, erroDoEmail, erroDoNascimento, erroDoTelefone, lerCodigos, linkDaLista, MAXIMO_DE_FAVORITOS } from './favoritos/regras.ts';

/* ---------------------------------- regras ------------------------------ */

test('WhatsApp com DDD, com ou sem o 55', () => {
  for (const certo of ['(11) 99999-9999', '1144443333', '+55 11 99999-9999']) assert.equal(erroDoTelefone(certo), '', certo);
  for (const errado of ['', '99999-9999', '123456789012345']) assert.notEqual(erroDoTelefone(errado), '', errado);
});

test('e-mail e senha', () => {
  assert.equal(erroDoEmail(' maria@exemplo.com.br '), '');
  for (const errado of ['', 'maria', 'maria@exemplo', 'maria @exemplo.com', `${'a'.repeat(200)}@b.com`]) assert.notEqual(erroDoEmail(errado), '', errado);
  assert.equal(erroDaSenha('12345678'), '');
  assert.notEqual(erroDaSenha('1234567'), '');
});

test('nascimento: data que existe e 18 anos completos em Jundiaí', () => {
  const agora = new Date('2026-12-08T12:00:00-03:00');
  assert.equal(erroDoNascimento('08/12/2008', agora), '');
  assert.match(erroDoNascimento('09/12/2008', agora), /18 anos/);
  // 22h do dia 8 em Jundiaí já é dia 9 em UTC: o aniversário ainda não chegou.
  assert.match(erroDoNascimento('09/12/2008', new Date('2026-12-08T22:00:00-03:00')), /18 anos/);
  for (const errado of ['', '8/12/1985', '31/02/1985', '00/01/1985', '10/13/1985', '05/09/1885', '1985-09-05']) {
    assert.match(erroDoNascimento(errado, agora), /dia, mês e ano/, errado);
  }
});

test('as barras entram enquanto a pessoa digita e não atrapalham ao apagar', () => {
  assert.equal(comBarras('05'), '05');
  assert.equal(comBarras('050'), '05/0');
  assert.equal(comBarras('05/'), '05');
  assert.equal(comBarras('05091985123'), '05/09/1985');
});

test('códigos: só no formato do cadastro, sem repetir e com teto', () => {
  assert.deepEqual(lerCodigos(['AP0683', 'AP0683', '../segredo', '', 7, null, 'CA-55']), ['AP0683', 'CA-55']);
  assert.deepEqual(lerCodigos('AP0683'), []);
  assert.equal(lerCodigos(Array.from({ length: 150 }, (_, i) => `AP${i}`)).length, MAXIMO_DE_FAVORITOS);
  assert.deepEqual(comMudanca(['AP1', 'AP2'], ['AP2', 'AP3'], true), ['AP1', 'AP2', 'AP3']);
  assert.deepEqual(comMudanca(['AP1', 'AP2'], ['AP2', 'AP3'], false), ['AP1']);
});

test('o link compartilhado leva só os códigos dos imóveis', () => {
  assert.equal(linkDaLista(['AP0683', 'CA0056']), 'https://www.lotusbrokers.com.br/lotus-favoritos?lista=AP0683,CA0056');
});

/* ---------------------------------- contas ------------------------------ */

const pastas: string[] = [];
after(() => Promise.all(pastas.map((p) => rm(p, { recursive: true, force: true }))));

async function novaPasta(): Promise<string> {
  const pasta = await mkdtemp(join(tmpdir(), 'favoritos-'));
  pastas.push(pasta);
  return pasta;
}

const MARIA: DadosDoCadastro = {
  email: 'maria@exemplo.com',
  telefone: '(11) 99999-9999',
  nascimento: '05/09/1985',
  senha: 'senha-da-maria',
  consentimento: true,
  codigos: ['AP0683'],
};

test('cadastro, entrada em outro aparelho e mudança na lista', async () => {
  const contas = criarContas(criarCofre(await novaPasta()));
  const nova = await contas.cadastrar(MARIA);
  assert.deepEqual([nova?.nova, nova?.favoritos], [true, ['AP0683']]);

  // Outro aparelho: e-mail com maiúscula, e o favorito que já estava lá entra na conta.
  const entrada = await contas.entrar(' Maria@Exemplo.com', MARIA.senha, ['CA0056']);
  assert.deepEqual([entrada?.nova, entrada?.favoritos], [false, ['AP0683', 'CA0056']]);
  assert.equal(await contas.entrar(MARIA.email, 'senha-errada', []), null);
  assert.equal(await contas.entrar('joao@exemplo.com', MARIA.senha, []), null);

  const conta = await contas.daSessao(nova?.sessao);
  assert.deepEqual(conta?.favoritos, ['AP0683', 'CA0056']);
  assert.deepEqual(await contas.mudarFavoritos(conta!.id, ['AP0683'], false), ['CA0056']);
});

test('mudanças ao mesmo tempo não se apagam', async () => {
  const contas = criarContas(criarCofre(await novaPasta()));
  const { id } = (await contas.daSessao((await contas.cadastrar(MARIA))!.sessao))!;
  await Promise.all(['AP1', 'AP2', 'AP3', 'AP4'].map((codigo) => contas.mudarFavoritos(id, [codigo], true)));
  assert.deepEqual(await contas.mudarFavoritos(id, ['AP0683'], false), ['AP1', 'AP2', 'AP3', 'AP4']);
});

test('sem consentimento não cria conta', async () => {
  const pasta = await novaPasta();
  assert.equal(await criarContas(criarCofre(pasta)).cadastrar({ ...MARIA, consentimento: false }), null);
  assert.deepEqual(await readdir(pasta), ['segredo']);
});

test('e-mail que já tem conta: outra senha só com o mesmo WhatsApp e nascimento', async () => {
  const contas = criarContas(criarCofre(await novaPasta()));
  const antiga = (await contas.cadastrar(MARIA))!;
  const senha = 'outra-senha';
  assert.equal(await contas.cadastrar({ ...MARIA, senha, nascimento: '06/09/1985' }), null);
  assert.equal(await contas.cadastrar({ ...MARIA, senha, telefone: '(11) 98888-8888' }), null);
  assert.ok(await contas.entrar(MARIA.email, MARIA.senha, []), 'a senha antiga continua valendo');

  // O mesmo número escrito de outro jeito, e sem marcar o consentimento de novo.
  const troca = await contas.cadastrar({ ...MARIA, senha, telefone: '+55 11 999999999', consentimento: false, codigos: [] });
  assert.deepEqual([troca?.nova, troca?.favoritos], [false, ['AP0683']]);
  assert.equal(await contas.daSessao(antiga.sessao), null, 'trocar a senha encerra as sessões abertas');
  assert.equal(await contas.entrar(MARIA.email, MARIA.senha, []), null);
  assert.ok(await contas.entrar(MARIA.email, senha, []));
});

test('a sessão vence, não aceita cookie mexido e acaba com a conta', async () => {
  const contas = criarContas(criarCofre(await novaPasta()));
  const agora = new Date('2026-12-08T12:00:00Z');
  const { sessao } = (await contas.cadastrar(MARIA, agora))!;
  const depois = (segundos: number) => new Date(agora.getTime() + segundos * 1000);
  assert.ok(await contas.daSessao(sessao, depois(SESSAO_EM_SEGUNDOS)));
  assert.equal(await contas.daSessao(sessao, depois(SESSAO_EM_SEGUNDOS + 1)), null);

  const [id, vence, assinatura] = sessao.split('.');
  for (const falsa of [undefined, '', 'x', `${id}.${Number(vence) + 1}.${assinatura}`, `${id}.${vence}.${'0'.repeat(64)}`, `../segredo.${vence}.${assinatura}`]) {
    assert.equal(await contas.daSessao(falsa, agora), null, falsa);
  }
  // Outro processo, com a mesma pasta, aceita a mesma sessão: é o que segura o deploy.
  assert.ok(await criarContas(criarCofre(pastas.at(-1)!)).daSessao(sessao, agora));

  await contas.apagar(id);
  assert.equal(await contas.daSessao(sessao, agora), null);
});

test('o arquivo da conta não traz nome, e-mail, telefone, nascimento nem senha', async () => {
  const pasta = await novaPasta();
  await criarContas(criarCofre(pasta)).cadastrar(MARIA);
  const [arquivo, ...outros] = await readdir(join(pasta, 'contas'));
  assert.deepEqual(outros, []);
  const texto = arquivo + (await readFile(join(pasta, 'contas', arquivo), 'utf8'));
  for (const dado of ['maria', '99999', '1985', MARIA.senha]) assert.ok(!texto.includes(dado), dado);
});

test('conta ilegível faz a operação falhar e não é gravada por cima', async () => {
  const pasta = await novaPasta();
  const contas = criarContas(criarCofre(pasta));
  await contas.cadastrar(MARIA);
  const [arquivo] = await readdir(join(pasta, 'contas'));
  await writeFile(join(pasta, 'contas', arquivo), '{"versao":2}');
  await assert.rejects(contas.entrar(MARIA.email, MARIA.senha, []), /versão desconhecida/);
  await assert.rejects(contas.cadastrar(MARIA), /versão desconhecida/);
  assert.equal(await readFile(join(pasta, 'contas', arquivo), 'utf8'), '{"versao":2}');
});

/* --------------------------------- servidor ----------------------------- */

test('limite de tentativas: por chave, e volta a aceitar depois da janela', () => {
  const estourou = criarLimite(2, 1000);
  assert.deepEqual([estourou('a', 0), estourou('a', 10), estourou('a', 20)], [false, false, true]);
  assert.equal(estourou('b', 20), false);
  assert.equal(estourou('a', 1005), false);
});

test('em produção o cadastro só liga com FAVORITOS_DATA_DIR', () => {
  assert.equal(pastaDasContas({ NODE_ENV: 'production' }), null);
  assert.equal(pastaDasContas({ NODE_ENV: 'production', FAVORITOS_DATA_DIR: ' /data/favoritos ' }), '/data/favoritos');
  assert.match(pastaDasContas({ NODE_ENV: 'development' }) ?? '', /\.dados.favoritos$/);
});
