import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bancoDoCliente } from './cliente-banco.ts';
import {
  acompanhamentoLiberado,
  arquivoLiberado,
  comQuemEstaAEtapa,
  lerTelefone,
  paginaDaProposta,
  paginaDoAcompanhamento,
  passosDaProposta,
  passosDoAcompanhamento,
  propostaExiste,
} from './cliente-fases.ts';
import { ehPaginaDeCliente } from './cliente-slug.ts';
import type { NegocioDoCliente } from './cliente-tipos.ts';

// Critérios de aceite da Fase 3 do Site do Cliente (proposta e acompanhamento).
// As rotas só desenham o que estas funções devolvem; testar aqui é testar o que
// chega ao navegador.

const BASE = '/erick.ferrigatti/teste-cliente-erick-0001';

function negocio(n: Partial<NegocioDoCliente> = {}): NegocioDoCliente {
  return {
    tipo: 'pronto',
    com_financiamento: true,
    imovel: { codigo: 'AP0693', empreendimento: null, unidade: null },
    estado: 'respondidas',
    datas_do_estado: { negociacao: '2026-11-10', proposta: '2026-11-12', respondidas: '2026-11-14' },
    valor_proposto: 1900000,
    entrada: 400000,
    financiamento: { banco: 'Banco de exemplo', valor: 1500000 },
    contraproposta: { valor: 1950000, em: '2026-11-14' },
    etapa: null,
    subetapa: null,
    responsavel: null,
    previsto: null,
    arquivos: [],
    ...n,
  };
}

const assinada = (n: Partial<NegocioDoCliente> = {}) =>
  negocio({ estado: 'assinadas', datas_do_estado: { assinadas: '2026-11-18' }, etapa: 'contrato', subetapa: 'Feitura', responsavel: 'imobiliaria', previsto: '2026-12-02', ...n });

// --- Quando cada página existe ----------------------------------------------

test('sem proposta na Dash: não existe a página da proposta nem a do acompanhamento', () => {
  assert.equal(propostaExiste(null), false);
  assert.deepEqual(paginaDaProposta('cliente', null, BASE), { tipo: 'nao_existe' });
  assert.deepEqual(paginaDoAcompanhamento('cliente', null, BASE), { tipo: 'nao_existe' });
  assert.equal(arquivoLiberado('cliente', null, 'proposta'), false);
});

test('proposta arquivada na Dash some do mesmo jeito', () => {
  const n = negocio({ estado: 'arquivadas', arquivos: ['proposta'] });
  assert.deepEqual(paginaDaProposta('cliente', n, BASE), { tipo: 'nao_existe' });
  assert.deepEqual(paginaDoAcompanhamento('cliente', n, BASE), { tipo: 'nao_existe' });
  assert.equal(arquivoLiberado('cliente', n, 'proposta'), false);
});

test('proposta registrada e não assinada: a proposta abre; o acompanhamento só avisa, sem dado nenhum', () => {
  const n = negocio({ arquivos: ['proposta', 'contrato'] });
  const proposta = paginaDaProposta('cliente', n, BASE);
  assert.equal(proposta.tipo, 'proposta');
  assert.equal(proposta.tipo === 'proposta' && proposta.acompanhamentoLiberado, false);
  const acompanhamento = paginaDoAcompanhamento('cliente', n, BASE);
  // Nada do negócio na resposta: só o tipo.
  assert.equal(JSON.stringify(acompanhamento), '{"tipo":"aguardando"}');
  // O contrato existe na Dash, mas o acompanhamento ainda não foi liberado.
  assert.equal(arquivoLiberado('cliente', n, 'contrato'), false);
  assert.equal(arquivoLiberado('cliente', n, 'proposta'), true);
});

test('proposta assinada: o acompanhamento abre em "Proposta aceita" concluída, e a proposta leva até ele', () => {
  const n = assinada({ arquivos: ['proposta-assinada'] });
  assert.equal(acompanhamentoLiberado(n), true);
  const proposta = paginaDaProposta('cliente', n, BASE);
  assert.equal(proposta.tipo === 'proposta' && proposta.acompanhamentoLiberado, true);
  const acompanhamento = paginaDoAcompanhamento('cliente', n, BASE);
  assert.equal(acompanhamento.tipo, 'acompanhamento');
  if (acompanhamento.tipo !== 'acompanhamento') return;
  assert.equal(acompanhamento.passos[0].titulo, 'Proposta aceita');
  assert.equal(acompanhamento.passos[0].situacao, 'feito');
  assert.equal(acompanhamento.passos[0].data, '2026-11-18');
  assert.equal(arquivoLiberado('cliente', n, 'proposta-assinada'), true);
});

test('convidado e link de convite: nenhuma das duas páginas, nenhum valor, etapa ou arquivo', () => {
  const n = assinada({ arquivos: ['proposta', 'proposta-assinada', 'minuta', 'contrato', 'matricula'] });
  for (const papel of ['convidado', 'convite'] as const) {
    const proposta = paginaDaProposta(papel, n, BASE);
    const acompanhamento = paginaDoAcompanhamento(papel, n, BASE);
    assert.deepEqual(proposta, { tipo: 'nao_existe' }, papel);
    assert.deepEqual(acompanhamento, { tipo: 'nao_existe' }, papel);
    const tudo = JSON.stringify([proposta, acompanhamento]);
    for (const dado of ['1900000', '400000', 'Banco de exemplo', 'Feitura', 'AP0693', '/arquivo/']) assert.ok(!tudo.includes(dado), `${papel}: ${dado}`);
    for (const arquivo of n.arquivos) assert.equal(arquivoLiberado(papel, n, arquivo), false);
  }
});

// --- Arquivos ---------------------------------------------------------------

test('arquivo ausente mostra o texto de espera, nunca um link quebrado', () => {
  const sem = paginaDaProposta('cliente', negocio(), BASE);
  assert.ok(sem.tipo === 'proposta');
  assert.deepEqual(sem.arquivos, [
    { arquivo: 'proposta', titulo: 'Proposta', href: null, nota: 'Seu corretor vai anexar a proposta aqui.' },
    { arquivo: 'proposta-assinada', titulo: 'Proposta assinada', href: null, nota: 'Aparece aqui assim que todos assinarem.' },
  ]);
  // A assinada já anexada, mas com a proposta ainda aberta no Jurídico, continua em espera: a rota do arquivo daria 404.
  const com = paginaDaProposta('cliente', negocio({ arquivos: ['proposta', 'proposta-assinada'] }), BASE);
  assert.ok(com.tipo === 'proposta');
  assert.deepEqual(com.arquivos.map((a) => a.href), [`${BASE}/arquivo/proposta`, null]);
  assert.equal(com.arquivos[0].nota, 'Enviada em 12/11/2026');
  const assinadaComArquivo = paginaDaProposta('cliente', assinada({ arquivos: ['proposta-assinada'] }), BASE);
  assert.ok(assinadaComArquivo.tipo === 'proposta');
  assert.equal(assinadaComArquivo.arquivos[1].href, `${BASE}/arquivo/proposta-assinada`);
  assert.equal(assinadaComArquivo.arquivos[1].nota, 'Assinada por todos em 18/11/2026');

  const acompanhamento = paginaDoAcompanhamento('cliente', assinada({ arquivos: ['contrato'] }), BASE);
  assert.ok(acompanhamento.tipo === 'acompanhamento');
  const porArquivo = Object.fromEntries(acompanhamento.arquivos.map((a) => [a.arquivo, a]));
  assert.equal(porArquivo['proposta-assinada'].href, null);
  assert.equal(porArquivo['proposta-assinada'].nota, 'Aparece aqui quando a Lotus anexar.');
  assert.equal(porArquivo.contrato.href, `${BASE}/arquivo/contrato`);
  assert.equal(porArquivo.contrato.titulo, 'Contrato de compra e venda');
  // A matrícula só aparece quando existe.
  assert.equal(porArquivo.matricula, undefined);
  const completo = paginaDoAcompanhamento('cliente', assinada({ arquivos: ['matricula', 'contrato', 'minuta', 'proposta-assinada'] }), BASE);
  assert.ok(completo.tipo === 'acompanhamento');
  assert.deepEqual(completo.arquivos.map((a) => a.titulo), ['Proposta assinada', 'Contrato de compra e venda', 'Matrícula do imóvel']);
  assert.ok(completo.arquivos.every((a) => a.href === `${BASE}/arquivo/${a.arquivo}`));
});

test('a minuta abre na página da proposta, antes de o contrato ser assinado', () => {
  const n = negocio({ estado: 'contrato', arquivos: ['proposta', 'minuta', 'contrato'] });
  const proposta = paginaDaProposta('cliente', n, BASE);
  assert.ok(proposta.tipo === 'proposta');
  assert.deepEqual(proposta.arquivos.at(-1), { arquivo: 'minuta', titulo: 'Minuta do contrato', href: `${BASE}/arquivo/minuta`, nota: null });
  assert.equal(arquivoLiberado('cliente', n, 'minuta'), true);
  assert.equal(arquivoLiberado('cliente', n, 'contrato'), false);
});

test('endereço com um arquivo que não é do negócio não abre', () => {
  const n = assinada({ arquivos: ['contrato'] });
  for (const tipo of ['minuta', 'Contrato', 'portal', '../contrato', '']) assert.equal(arquivoLiberado('cliente', n, tipo), false, tipo);
});

test('telefone para abrir o arquivo: de 8 a 30 caracteres, com ou sem máscara', () => {
  for (const certo of ['(11) 99999-0000', '11999990000', '+55 11 99999-0000', '4444-3333']) assert.equal(lerTelefone(certo), certo);
  assert.equal(lerTelefone(' 11 99999-0000 '), '11 99999-0000');
  for (const errado of ['', '9999-000', 'meu telefone', `${'1'.repeat(31)}`, null, 11999990000]) assert.equal(lerTelefone(errado), '', String(errado));
});

test('o link do arquivo vem da Dash, com a chave do servidor e o telefone digitado', async (t) => {
  const pedidos: { url: string; init: RequestInit }[] = [];
  let resposta = () => Promise.resolve(new Response('{}'));
  t.mock.method(globalThis, 'fetch', (url: string, init: RequestInit) => {
    pedidos.push({ url, init });
    return resposta();
  });
  t.mock.method(console, 'error', () => {});
  const responder = (status: number, corpo: string) => {
    resposta = () => Promise.resolve(new Response(corpo, { status }));
    return bancoDoCliente().linkDoArquivo('token-do-cliente', 'contrato', '(11) 99999-0000');
  };
  const foraDoAr = { falha: 'fora_do_ar' };

  // Sem a configuração, nem sai do servidor.
  delete process.env.DASH_API_URL;
  delete process.env.DASH_API_KEY;
  assert.deepEqual(await responder(200, '{"url":"https://dash/arquivo"}'), foraDoAr);
  assert.equal(pedidos.length, 0);

  process.env.DASH_API_URL = 'https://dash.exemplo/';
  process.env.DASH_API_KEY = 'chave-de-teste';
  t.after(() => {
    delete process.env.DASH_API_URL;
    delete process.env.DASH_API_KEY;
  });
  assert.deepEqual(await responder(200, '{"url":"https://dash/arquivo"}'), { url: 'https://dash/arquivo' });
  const [{ url, init }] = pedidos;
  assert.equal(url, 'https://dash.exemplo/api/v1/site-do-cliente/arquivo');
  assert.equal(init.method, 'POST');
  assert.equal(new Headers(init.headers).get('authorization'), 'Bearer chave-de-teste');
  assert.deepEqual(JSON.parse(String(init.body)), { token: 'token-do-cliente', arquivo: 'contrato', telefone: '(11) 99999-0000' });

  assert.deepEqual(await responder(200, '{"success":true,"data":{"url":"https://dash/arquivo"}}'), { url: 'https://dash/arquivo' });
  // Telefone errado e página travada: a mesma resposta.
  assert.deepEqual(await responder(404, '{"success":false,"error":{"code":"arquivo_indisponivel"}}'), { falha: 'recusado' });
  // Dash sem o endpoint, com erro, com página de HTML ou com link que não é https: não é culpa do telefone.
  assert.deepEqual(await responder(404, '{"success":false,"error":{"code":"NOT_FOUND"}}'), foraDoAr);
  assert.deepEqual(await responder(500, ''), foraDoAr);
  assert.deepEqual(await responder(200, '<html></html>'), foraDoAr);
  assert.deepEqual(await responder(200, '{"url":"javascript:alert(1)"}'), foraDoAr);
  resposta = () => Promise.reject(new Error('sem rede'));
  assert.deepEqual(await bancoDoCliente().linkDoArquivo('token-do-cliente', 'contrato', '11999990000'), foraDoAr);
});

test('no lançamento, o contrato é com a construtora e não há matrícula', () => {
  const n = assinada({ tipo: 'lancamento', imovel: { codigo: null, empreendimento: 'Allegrato', unidade: 'Torre A, unidade 38' }, arquivos: ['matricula'] });
  const acompanhamento = paginaDoAcompanhamento('cliente', n, BASE);
  assert.ok(acompanhamento.tipo === 'acompanhamento');
  assert.equal(acompanhamento.imovel, 'Allegrato, Torre A, unidade 38');
  assert.deepEqual(acompanhamento.arquivos.map((a) => a.titulo), ['Proposta assinada', 'Contrato com a construtora']);
});

// --- Documentos do cliente ----------------------------------------------------

test('os documentos só aparecem quando a Dash manda, e o aviso do passo leva à lista', () => {
  const sem = paginaDoAcompanhamento('cliente', assinada({ responsavel: 'cliente' }), BASE);
  assert.ok(sem.tipo === 'acompanhamento');
  assert.equal(sem.documentos, null);
  assert.ok(sem.passos.every((p) => !p.esperaDocumentos));

  const documentos = [{ nome: 'CPF', recebido: true }, { nome: 'Holerite', recebido: false }];
  const com = paginaDoAcompanhamento('cliente', assinada({ responsavel: 'cliente', documentos }), BASE);
  assert.ok(com.tipo === 'acompanhamento');
  assert.deepEqual(com.documentos, { lista: documentos, faltam: 1, portal: null });
  assert.deepEqual(com.passos.filter((p) => p.esperaDocumentos).map((p) => p.chave), ['contrato:feitura']);
  // Com a etapa em outras mãos, o passo não cobra o cliente.
  assert.ok(passosDoAcompanhamento(assinada({ documentos })).every((p) => !p.esperaDocumentos));
});

// --- Linha do tempo da proposta -----------------------------------------------

test('a proposta segue os estados da Dash, com a contraproposta e a data', () => {
  const passos = passosDaProposta(negocio());
  assert.deepEqual(passos.map((p) => p.titulo), ['Negociação', 'Proposta enviada', 'Resposta do vendedor', 'Contrato da proposta', 'Proposta assinada']);
  assert.deepEqual(passos.map((p) => p.situacao), ['feito', 'feito', 'agora', 'falta', 'falta']);
  assert.equal(passos[0].data, '2026-11-10');
  assert.match(passos[2].nota ?? '', /^Contraproposta de R\$\s1\.950\.000$/);
  assert.equal(passos[2].data, '2026-11-14');
  assert.equal(passos[3].data, null);
  // Assinada: tudo feito, nada "agora".
  assert.deepEqual(passosDaProposta(assinada()).map((p) => p.situacao), ['feito', 'feito', 'feito', 'feito', 'feito']);
});

// --- Acompanhamento ---------------------------------------------------------

test('pronto: subetapas do Contrato com os nomes da Dash, e "Agora está com" no passo atual', () => {
  const passos = passosDoAcompanhamento(assinada());
  assert.deepEqual(passos.map((p) => p.titulo), [
    'Proposta aceita',
    'Contrato · Due diligence',
    'Contrato · Feitura',
    'Contrato · Em análise',
    'Contrato · ITBI',
    'Contrato · Escritura',
    'Contrato · Registro',
    'Compra concluída',
    'Pós-vendas · Relacionamento',
  ]);
  assert.deepEqual(passos.map((p) => p.situacao), ['feito', 'feito', 'agora', 'falta', 'falta', 'falta', 'falta', 'falta', 'falta']);
  const atual = passos[2];
  assert.equal(atual.comQuem, 'Agora está com a Lotus.');
  assert.equal(atual.previsto, '2026-12-02');
  assert.ok(passos.filter((p) => p.situacao !== 'agora').every((p) => p.comQuem === null && p.previsto === null));
  // A data de cada subetapa concluída, só nos passos feitos.
  const datas = passosDoAcompanhamento(assinada({ subetapas_concluidas: { 'Due Diligence': '2026-11-25', Feitura: '2026-12-01' } })).map((p) => p.data);
  assert.deepEqual(datas.slice(0, 4), ['2026-11-18', '2026-11-25', null, null]);
  // Subetapa escrita de outro jeito na Dash ainda acha o passo.
  for (const subetapa of ['em analise', 'em-analise']) assert.equal(passosDoAcompanhamento(assinada({ subetapa }))[3].situacao, 'agora', subetapa);
  assert.equal(passosDoAcompanhamento(assinada({ subetapa: 'due-diligence' }))[1].situacao, 'agora');
});

test('as subetapas do banco, na compra financiada, aparecem como "Em análise"', () => {
  for (const subetapa of ['Em análise · Aprovação de crédito', 'avaliacao', 'assinatura-financiamento', null]) {
    const atual = passosDoAcompanhamento(assinada({ subetapa, responsavel: 'banco' })).find((p) => p.situacao === 'agora');
    assert.equal(atual?.titulo, 'Contrato · Em análise', String(subetapa));
    assert.equal(atual?.nota, 'O banco analisa o financiamento');
  }
});

test('assinada ainda em "Proposta aceita": o atual é o primeiro passo do contrato', () => {
  const passos = passosDoAcompanhamento(assinada({ etapa: 'proposta_aceita', subetapa: 'Em negociação' }));
  assert.equal(passos[0].situacao, 'feito');
  assert.equal(passos[1].situacao, 'agora');
});

test('lançamento: o Termo de comissionamento aparece só como "Contrato"', () => {
  const passos = passosDoAcompanhamento(assinada({ tipo: 'lancamento', subetapa: 'Termo de comissionamento', responsavel: 'construtora' }));
  assert.deepEqual(passos.map((p) => p.titulo), ['Proposta aceita', 'Contrato', 'Compra concluída', 'Pós-vendas · Relacionamento']);
  assert.equal(passos[1].situacao, 'agora');
  assert.equal(passos[1].comQuem, 'Agora está com a construtora.');
  assert.ok(!JSON.stringify(passos).includes('comissionamento'));
});

test('"A receber" e "Recebido" (comissão) aparecem como "Compra concluída", já feita', () => {
  for (const etapa of ['a_receber', 'recebido'] as const) {
    const passos = passosDoAcompanhamento(assinada({ etapa, subetapa: null }));
    const concluida = passos.find((p) => p.chave === 'compra_concluida');
    assert.equal(concluida?.situacao, 'feito', etapa);
    assert.equal(passos.at(-1)?.situacao, 'falta', etapa);
    assert.ok(!passos.some((p) => p.situacao === 'agora'), etapa);
    assert.ok(!JSON.stringify(passos).match(/A receber|Recebido/), etapa);
  }
  const pos = passosDoAcompanhamento(assinada({ etapa: 'pos_vendas', subetapa: 'Relacionamento' }));
  assert.equal(pos.at(-1)?.situacao, 'agora');
  assert.ok(pos.slice(0, -1).every((p) => p.situacao === 'feito'));
});

test('quem está com a etapa, como o cliente lê', () => {
  assert.equal(comQuemEstaAEtapa('cliente'), 'Agora é com você.');
  assert.equal(comQuemEstaAEtapa('banco'), 'Agora está com o banco.');
  assert.equal(comQuemEstaAEtapa('cartorio'), 'Agora está com o cartório.');
  assert.equal(comQuemEstaAEtapa(null), null);
});

// --- Endereços ----------------------------------------------------------------

test('a proposta, o acompanhamento e os arquivos também ficam sem medição de terceiros', () => {
  for (const rota of [`${BASE}/proposta`, `${BASE}/acompanhamento`, `${BASE}/arquivo/contrato`]) assert.equal(ehPaginaDeCliente(rota), true, rota);
  for (const rota of [`${BASE}/outra`, `${BASE}/arquivo`, `${BASE}/proposta/x`, '/lotus-blog/sextou-em-jundiai-16-a-18-de-outubro/proposta', '/oasis/midia/foto.webp', '/doppio-jundiai/plantas/tipo191a.webp']) {
    assert.equal(ehPaginaDeCliente(rota), false, rota);
  }
});
