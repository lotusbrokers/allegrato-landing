import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { FORMATO_DO_SLUG, ehPaginaDeCliente, slugDoCliente, slugsCandidatos } from './cliente-slug.ts';
import { aberturasNoDia, deveAvisarCorretor, diaEmSaoPaulo, mensagemDoAviso } from './cliente-aberturas.ts';
import { EVENTOS_DO_CONVIDADO, paginaParaOPapel, pode } from './cliente-permissoes.ts';
import { escreverNumero, lerNumero, lerSimulacao } from './cliente-simulacao.ts';
import type { PaginaDoCliente } from './cliente-tipos.ts';

// --- Slug -------------------------------------------------------------------

test('o slug é nome.sobrenome sem acento, e sobrenome não é partícula', () => {
  assert.equal(slugDoCliente('Erick Ferrigatti'), 'erick.ferrigatti');
  assert.equal(slugDoCliente('  José   Antônio da Conceição  '), 'jose.conceicao');
  assert.equal(slugDoCliente('Maria da Silva'), 'maria.silva');
  assert.equal(slugDoCliente("Ana D'Ávila"), 'ana.davila');
  assert.equal(slugDoCliente('Erick'), 'erick');
  // Sem letra que sirva (vazio, só símbolos): o banco precisa de algo no formato.
  assert.equal(slugDoCliente(''), 'cliente');
  assert.equal(slugDoCliente('🙂 ???'), 'cliente');
});

test('em colisão, o sufixo é curto e todos os candidatos passam no CHECK do banco', () => {
  const c = slugsCandidatos('Erick Ferrigatti', 4);
  assert.deepEqual(c, ['erick.ferrigatti', 'erick.ferrigatti-2', 'erick.ferrigatti-3', 'erick.ferrigatti-4']);
  for (const s of [...slugsCandidatos('Maria da Silva'), ...slugsCandidatos(''), ...slugsCandidatos('Erick')]) {
    assert.match(s, FORMATO_DO_SLUG, s);
  }
  assert.equal(slugsCandidatos('Erick').length, 20);
});

test('só a página do cliente fica sem medição de terceiros, nenhuma outra rota do site', () => {
  assert.equal(ehPaginaDeCliente('/erick.ferrigatti/teste-cliente-erick-0001'), true);
  assert.equal(ehPaginaDeCliente('/erick.ferrigatti-2/Ab3_xY9-kLm2Pq7rSt1uV0/'), true);
  for (const rota of ['/', '/lotus-imovel/AP0693', '/lotus-busca/casas-em-itupeva', '/oasis/midia', '/lotus-bairro/eloy-chaves',
    '/lotus-corretores/lara-matos', '/area-do-corretor/clientes', '/erick.ferrigatti', '/lotus-blog/sextou-em-jundiai-o-que-fazer-fim-de-semana-novembro-2026']) {
    assert.equal(ehPaginaDeCliente(rota), false, rota);
  }
});

test('nenhuma pasta de app/ passa por página de cliente, nem com um endereço comprido embaixo', () => {
  const app = new URL('../app/', import.meta.url);
  const pastas = (onde: URL) => readdirSync(onde, { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name);
  for (const pasta of pastas(app).filter((nome) => nome !== '[cliente]')) {
    for (const filha of pastas(new URL(`${pasta}/`, app))) {
      const rota = `/${pasta}/${filha.startsWith('[') ? 'manduca-empreendimentos' : filha}`;
      assert.equal(ehPaginaDeCliente(rota), false, rota);
    }
  }
});

// --- Regra das 3 aberturas no dia -------------------------------------------

// 16/11/2026 em São Paulo (UTC-3, sem horário de verão).
const sp = (hhmm: string) => new Date(`2026-11-16T${hhmm}:00-03:00`);

test('três aberturas espaçadas no mesmo dia avisam o corretor', () => {
  const carregamentos = [sp('09:00'), sp('12:30'), sp('18:05')];
  assert.equal(aberturasNoDia(carregamentos, sp('18:05')), 3);
  assert.equal(deveAvisarCorretor(carregamentos, sp('18:05')), true);
  assert.equal(deveAvisarCorretor(carregamentos.slice(0, 2), sp('12:30')), false);
});

test('recarregar em menos de 10 minutos não é outra abertura', () => {
  // Três carregamentos em 9 minutos: uma abertura só.
  assert.equal(aberturasNoDia([sp('09:00'), sp('09:04'), sp('09:09')], sp('09:09')), 1);
  // Exatos 10 minutos depois da abertura anterior contam.
  assert.equal(aberturasNoDia([sp('09:00'), sp('09:10'), sp('09:20')], sp('09:20')), 3);
  // Recarga a cada 5 min por 20 min: aberturas aos 0, 10 e 20 (mede-se da abertura, não da recarga).
  const recargas = ['09:00', '09:05', '09:10', '09:15', '09:20'].map(sp);
  assert.equal(aberturasNoDia(recargas, sp('09:20')), 3);
});

test('o dia é o de São Paulo, não o do servidor', () => {
  // 23h50 de 15/11 em São Paulo já é 16/11 em UTC: não conta para o dia 16.
  const ontemAnoite = new Date('2026-11-15T23:50:00-03:00');
  assert.equal(diaEmSaoPaulo(ontemAnoite), '2026-11-15');
  assert.equal(aberturasNoDia([ontemAnoite, sp('00:10'), sp('08:00')], sp('08:00')), 2);
  // Aceita o texto ISO que o banco devolve.
  assert.equal(aberturasNoDia(['2026-11-16T12:00:00Z', '2026-11-16T15:00:00.000Z', 'lixo'], sp('12:00')), 2);
});

test('a mensagem ao corretor diz quem e o quê, sem gênero', () => {
  assert.equal(mensagemDoAviso('Erick', 'AP0018'), 'Erick está olhando o AP0018 agora, ligue.');
  assert.equal(mensagemDoAviso('Erick', null), 'Erick abriu a página 3 vezes hoje, ligue.');
  assert.equal(mensagemDoAviso('  ', 'AP0018'), 'Seu lead está olhando o AP0018 agora, ligue.');
});

// --- Permissões de convidado ------------------------------------------------

const pagina = (papel: PaginaDoCliente['papel']): PaginaDoCliente => ({
  papel,
  convidado: papel === 'convidado' ? { id: 'c1', nome: 'Ana' } : null,
  slug: 'erick.ferrigatti',
  modo: 'selecao',
  mensagem: 'Separei estes para você.',
  primeiro_nome: 'Erick',
  consentimento_em: '2026-11-16T12:00:00Z',
  token_convite: 'convite-secreto-1234567890',
  corretor: { id: 'b1', nome: 'Lara Matos', foto: null },
  imoveis: [
    { codigo: 'AP0018', ordem: 1, por_que_combina: 'Perto da escola.', simulacao: { banco: 'Caixa', entrada: 100000, parcela: 3200, prazo_meses: 420, feita_em: '2026-11-10' } },
  ],
  favoritos: ['AP0018'],
  votos: [],
});

test('convidado vota, mas não mexe na lista, no consentimento nem pede remoção', () => {
  assert.equal(pode('convidado', 'votar'), true);
  for (const acao of ['favoritar', 'reordenar', 'consentir', 'remover'] as const) assert.equal(pode('convidado', acao), false, acao);
  assert.equal(EVENTOS_DO_CONVIDADO.has('votou'), true);
  assert.equal(EVENTOS_DO_CONVIDADO.has('abriu'), false);
});

test('quem só tem o link de convite não faz nada antes de dizer o nome', () => {
  for (const acao of ['favoritar', 'reordenar', 'votar', 'consentir', 'remover', 'evento'] as const) assert.equal(pode('convite', acao), false, acao);
});

test('o cliente faz tudo na própria página', () => {
  for (const acao of ['favoritar', 'reordenar', 'votar', 'consentir', 'remover', 'evento'] as const) assert.equal(pode('cliente', acao), true, acao);
});

test('convidado e convite nunca recebem simulação, consentimento nem o link de convite', () => {
  for (const papel of ['convidado', 'convite'] as const) {
    const vista = paginaParaOPapel(pagina(papel));
    assert.equal(vista.imoveis[0].simulacao, null, papel);
    assert.equal(vista.token_convite, null, papel);
    assert.equal(vista.consentimento_em, null, papel);
    // O resto continua: imóveis, texto do corretor e favoritos.
    assert.equal(vista.imoveis[0].por_que_combina, 'Perto da escola.');
  }
  const doCliente = paginaParaOPapel(pagina('cliente'));
  assert.equal(doCliente.imoveis[0].simulacao?.banco, 'Caixa');
  assert.equal(doCliente.token_convite, 'convite-secreto-1234567890');
});

// --- Simulação anexada pelo corretor ------------------------------------------

test('valor da simulação: o que o corretor digita e o que o campo devolve dão o mesmo número', () => {
  for (const digitado of ['14.200,50', 'R$ 14.200,50', '14200,5', '14200.5', '14200.50']) assert.equal(lerNumero(digitado), 14200.5, digitado);
  for (const digitado of ['400.000', '400000', 'R$ 400.000,00']) assert.equal(lerNumero(digitado), 400000, digitado);
  assert.equal(lerNumero('1.234.567'), 1234567);
  for (const digitado of ['', '0', 'a combinar', '1.2.3,4,5']) assert.equal(lerNumero(digitado), null, digitado);
  // O campo volta escrito como o corretor escreve, e salvar de novo não muda o valor.
  assert.equal(escreverNumero(14200.5), '14.200,50');
  assert.equal(escreverNumero(400000), '400.000');
  assert.equal(escreverNumero(undefined), '');
  for (const n of [0.5, 999, 1000, 14200.5, 14200.55, 1234567]) assert.equal(lerNumero(escreverNumero(n)), n);
});

test('a simulação só entra completa; em branco é sem simulação', () => {
  const formulario = (campos: Record<string, string>) => {
    const f = new FormData();
    for (const [nome, valor] of Object.entries(campos)) f.set(nome, valor);
    return f;
  };
  const completa = { banco: 'Banco de exemplo', entrada: '400.000', parcela: '14.200,50', prazo_meses: '360', sistema: 'SAC', feita_em: '2026-12-08' };
  assert.deepEqual(lerSimulacao(formulario(completa)), { banco: 'Banco de exemplo', entrada: 400000, parcela: 14200.5, prazo_meses: 360, sistema: 'SAC', feita_em: '2026-12-08' });
  assert.equal(lerSimulacao(formulario({ ...completa, feita_em: '' })), 'incompleta');
  assert.equal(lerSimulacao(formulario({ banco: 'Banco de exemplo' })), 'incompleta');
  assert.equal(lerSimulacao(formulario({ banco: ' ', entrada: '', sistema: '' })), null);
  // Sem o sistema (SAC ou Price) também vale: nem toda proposta de banco diz.
  assert.deepEqual(Object.keys(lerSimulacao(formulario({ ...completa, sistema: '' })) ?? {}), ['banco', 'entrada', 'parcela', 'prazo_meses', 'feita_em']);
});
