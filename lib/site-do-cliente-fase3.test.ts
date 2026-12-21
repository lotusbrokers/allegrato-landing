import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bancoDoCliente } from './cliente-banco.ts';
import {
  acompanhamentoLiberado,
  arquivoLiberado,
  certidaoLiberada,
  comQuemEstaAEtapa,
  contratoAssinado,
  lerPedido,
  lerTelefone,
  paginaDaProposta,
  paginaDeVoltaDoArquivo,
  paginaDoAcompanhamento,
  passosDaProposta,
  passosDoAcompanhamento,
  pedidoLiberado,
  propostaExiste,
} from './cliente-fases.ts';
import { ehPaginaDeCliente } from './cliente-slug.ts';
import type { CertidaoDoNegocio, EtapaDoJuridico, NegocioDoCliente } from './cliente-tipos.ts';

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

/** Proposta aceita: "Contrato" na Dash, com o contrato sendo feito. */
const aceita = (n: Partial<NegocioDoCliente> = {}) =>
  negocio({ estado: 'contrato', datas_do_estado: { contrato: '2026-11-16' }, etapa: 'contrato', subetapa: 'Feitura', responsavel: 'imobiliaria', previsto: '2026-12-02', ...n });

/** Contrato assinado por todos: "Assinadas" na Dash, com o banco analisando o crédito. */
const assinada = (n: Partial<NegocioDoCliente> = {}) =>
  aceita({ estado: 'assinadas', datas_do_estado: { contrato: '2026-11-16', assinadas: '2026-11-28' }, subetapa: 'Em análise · Aprovação de crédito', responsavel: 'banco', ...n });

/** Compra sem financiamento. */
const A_VISTA: Partial<NegocioDoCliente> = { com_financiamento: false, financiamento: null };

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

test('proposta em negociação: a proposta abre; o acompanhamento só avisa, sem dado nenhum', () => {
  for (const estado of ['negociacao', 'proposta', 'respondidas'] as const) {
    const n = negocio({ estado, arquivos: ['proposta', 'proposta-assinada'] });
    const proposta = paginaDaProposta('cliente', n, BASE);
    assert.equal(proposta.tipo, 'proposta', estado);
    assert.equal(proposta.tipo === 'proposta' && proposta.acompanhamentoLiberado, false, estado);
    // Nada do negócio na resposta: só o tipo.
    assert.equal(JSON.stringify(paginaDoAcompanhamento('cliente', n, BASE)), '{"tipo":"aguardando"}', estado);
    // Um contrato assinado anexado antes da hora não abre.
    assert.equal(arquivoLiberado('cliente', n, 'proposta-assinada'), false, estado);
    assert.equal(arquivoLiberado('cliente', n, 'proposta'), true, estado);
  }
});

test('proposta aceita ("Contrato" na Dash): o acompanhamento abre, com "Proposta aceita" concluída no dia da aceitação', () => {
  const n = aceita({ arquivos: ['proposta', 'contrato', 'proposta-assinada', 'matricula'] });
  assert.equal(acompanhamentoLiberado(n), true);
  assert.equal(contratoAssinado(n), false);
  const proposta = paginaDaProposta('cliente', n, BASE);
  assert.ok(proposta.tipo === 'proposta');
  assert.equal(proposta.acompanhamentoLiberado, true);
  assert.equal(proposta.contratoAssinado, false);
  const acompanhamento = paginaDoAcompanhamento('cliente', n, BASE);
  assert.ok(acompanhamento.tipo === 'acompanhamento');
  assert.equal(acompanhamento.passos[0].titulo, 'Proposta aceita');
  assert.equal(acompanhamento.passos[0].situacao, 'feito');
  assert.equal(acompanhamento.passos[0].data, '2026-11-16');
  // A minuta abre; o contrato assinado e a matrícula, anexados antes da hora, não.
  assert.equal(arquivoLiberado('cliente', n, 'contrato'), true);
  assert.equal(arquivoLiberado('cliente', n, 'proposta-assinada'), false);
  assert.equal(arquivoLiberado('cliente', n, 'matricula'), false);
});

test('contrato assinado: abrem o contrato assinado e a matrícula, e a proposta continua levando ao acompanhamento', () => {
  const n = assinada({ arquivos: ['proposta-assinada', 'matricula'] });
  assert.equal(acompanhamentoLiberado(n), true);
  assert.equal(contratoAssinado(n), true);
  const proposta = paginaDaProposta('cliente', n, BASE);
  assert.ok(proposta.tipo === 'proposta');
  assert.equal(proposta.acompanhamentoLiberado, true);
  assert.equal(proposta.contratoAssinado, true);
  assert.equal(paginaDoAcompanhamento('cliente', n, BASE).tipo, 'acompanhamento');
  assert.equal(arquivoLiberado('cliente', n, 'proposta-assinada'), true);
  assert.equal(arquivoLiberado('cliente', n, 'matricula'), true);
});

test('convidado e link de convite: nenhuma das duas páginas, nenhum valor, etapa ou arquivo', () => {
  for (const n of [aceita({ arquivos: ['proposta', 'contrato'] }), assinada({ arquivos: ['proposta', 'contrato', 'proposta-assinada', 'matricula'] })]) {
    for (const papel of ['convidado', 'convite'] as const) {
      const proposta = paginaDaProposta(papel, n, BASE);
      const acompanhamento = paginaDoAcompanhamento(papel, n, BASE);
      assert.deepEqual(proposta, { tipo: 'nao_existe' }, papel);
      assert.deepEqual(acompanhamento, { tipo: 'nao_existe' }, papel);
      const tudo = JSON.stringify([proposta, acompanhamento]);
      for (const dado of ['1900000', '400000', 'Banco de exemplo', 'Feitura', 'AP0693', '/arquivo/']) assert.ok(!tudo.includes(dado), `${papel}: ${dado}`);
      for (const arquivo of n.arquivos) assert.equal(arquivoLiberado(papel, n, arquivo), false);
    }
  }
});

// --- Arquivos ---------------------------------------------------------------

test('arquivo ausente mostra o texto de espera, nunca um link quebrado', () => {
  const sem = paginaDaProposta('cliente', negocio(), BASE);
  assert.ok(sem.tipo === 'proposta');
  assert.deepEqual(sem.arquivos, [
    { arquivo: 'proposta', titulo: 'Proposta', href: null, nota: 'Seu corretor vai anexar a proposta aqui.' },
    { arquivo: 'proposta-assinada', titulo: 'Contrato assinado', href: null, nota: 'Aparece aqui assim que todos assinarem.' },
  ]);
  // O contrato assinado já anexado, com a proposta ainda em negociação, continua em espera: a rota do arquivo daria 404.
  const com = paginaDaProposta('cliente', negocio({ arquivos: ['proposta', 'proposta-assinada'] }), BASE);
  assert.ok(com.tipo === 'proposta');
  assert.deepEqual(com.arquivos.map((a) => a.href), [`${BASE}/arquivo/proposta`, null]);
  assert.equal(com.arquivos[0].nota, 'Enviada em 12/11/2026');
  const assinadaComArquivo = paginaDaProposta('cliente', assinada({ arquivos: ['proposta-assinada'] }), BASE);
  assert.ok(assinadaComArquivo.tipo === 'proposta');
  assert.equal(assinadaComArquivo.arquivos[1].href, `${BASE}/arquivo/proposta-assinada`);
  assert.equal(assinadaComArquivo.arquivos[1].nota, 'Assinado por todos em 28/11/2026');

  // No acompanhamento, o contrato assinado sempre aparece; a minuta e a matrícula, só quando existem e já abrem.
  const emEspera = (nota: string) => [{ arquivo: 'proposta-assinada', titulo: 'Contrato assinado', href: null, nota }];
  const antes = paginaDoAcompanhamento('cliente', aceita(), BASE);
  assert.ok(antes.tipo === 'acompanhamento');
  assert.deepEqual(antes.arquivos, emEspera('Aparece aqui assim que todos assinarem.'));
  const depois = paginaDoAcompanhamento('cliente', assinada(), BASE);
  assert.ok(depois.tipo === 'acompanhamento');
  assert.deepEqual(depois.arquivos, emEspera('Aparece aqui quando a Lotus anexar.'));
  const completo = paginaDoAcompanhamento('cliente', assinada({ arquivos: ['matricula', 'contrato', 'proposta-assinada'] }), BASE);
  assert.ok(completo.tipo === 'acompanhamento');
  assert.deepEqual(completo.arquivos.map((a) => a.titulo), ['Contrato assinado', 'Matrícula do imóvel']);
  assert.ok(completo.arquivos.every((a) => a.href === `${BASE}/arquivo/${a.arquivo}`));
});

test('a minuta, que a Dash chama de "contrato", abre antes de todos assinarem, na proposta e no acompanhamento', () => {
  // Cada arquivo listado, com o link; sem link, o título vai entre parênteses.
  const listas = (n: NegocioDoCliente) => {
    const proposta = paginaDaProposta('cliente', n, BASE);
    const acompanhamento = paginaDoAcompanhamento('cliente', n, BASE);
    assert.ok(proposta.tipo === 'proposta' && acompanhamento.tipo === 'acompanhamento');
    const lista = (arquivos: { titulo: string; href: string | null }[]) => arquivos.map((a) => (a.href ? `${a.titulo} ${a.href}` : `(${a.titulo})`));
    return { proposta: lista(proposta.arquivos), acompanhamento: lista(acompanhamento.arquivos) };
  };
  const proposta = `Proposta ${BASE}/arquivo/proposta`;
  const minuta = `Minuta do contrato ${BASE}/arquivo/contrato`;
  const n = aceita({ arquivos: ['proposta', 'contrato'] });
  assert.deepEqual(listas(n), { proposta: [proposta, minuta, '(Contrato assinado)'], acompanhamento: [minuta, '(Contrato assinado)'] });
  // Antes de liberada na aba Conferir, a Dash não manda, e as páginas nem citam.
  assert.deepEqual(listas({ ...n, arquivos: ['proposta'] }), { proposta: [proposta, '(Contrato assinado)'], acompanhamento: ['(Contrato assinado)'] });
  // Depois de assinado, a minuta fica só na proposta, ao lado do contrato assinado.
  const assinado = `Contrato assinado ${BASE}/arquivo/proposta-assinada`;
  assert.deepEqual(listas(assinada({ arquivos: ['proposta', 'contrato', 'proposta-assinada'] })), { proposta: [proposta, minuta, assinado], acompanhamento: [assinado] });
});

test('o "Voltar" do arquivo leva à página que mostra o arquivo', () => {
  const antes = aceita({ arquivos: ['proposta', 'contrato'] });
  assert.equal(paginaDeVoltaDoArquivo(antes, 'proposta', BASE), 'proposta');
  assert.equal(paginaDeVoltaDoArquivo(antes, 'contrato', BASE), 'acompanhamento');
  const depois = assinada({ arquivos: ['proposta', 'contrato', 'proposta-assinada', 'matricula'] });
  assert.equal(paginaDeVoltaDoArquivo(depois, 'proposta', BASE), 'proposta');
  assert.equal(paginaDeVoltaDoArquivo(depois, 'contrato', BASE), 'proposta');
  assert.equal(paginaDeVoltaDoArquivo(depois, 'proposta-assinada', BASE), 'acompanhamento');
  assert.equal(paginaDeVoltaDoArquivo(depois, 'matricula', BASE), 'acompanhamento');
  // Minuta que chegasse ainda na negociação: o acompanhamento nem existe.
  assert.equal(paginaDeVoltaDoArquivo(negocio({ arquivos: ['proposta', 'contrato'] }), 'contrato', BASE), 'proposta');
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
    return bancoDoCliente().linkDoArquivo('token-do-cliente', { arquivo: 'contrato' }, '(11) 99999-0000');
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
  assert.deepEqual(await bancoDoCliente().linkDoArquivo('token-do-cliente', { arquivo: 'contrato' }, '11999990000'), foraDoAr);
});

// --- Certidões ----------------------------------------------------------------

function certidao(c: Partial<CertidaoDoNegocio> = {}): CertidaoDoNegocio {
  return {
    id: 'c1',
    nome: 'Certidão de Ações Trabalhistas',
    de: 'comprador',
    titular: 'JOAO DA SILVA',
    orgao: 'Tribunal Superior do Trabalho (TST)',
    resultado: 'Negativa',
    emitida_em: '2026-12-19',
    valida_ate: '2027-01-17',
    ...c,
  };
}

test('sem certidão da Dash, a proposta não tem a seção', () => {
  const proposta = paginaDaProposta('cliente', aceita(), BASE, '2026-12-21');
  assert.ok(proposta.tipo === 'proposta');
  assert.deepEqual(proposta.certidoes, []);
});

test('as certidões aparecem nos blocos da aba Certidões, com resultado, emissão e validade', () => {
  const certidoes = [
    certidao({ id: 'onus', nome: 'Certidão de Ônus Reais', de: 'imovel', titular: null, orgao: null, resultado: null, valida_ate: null }),
    certidao(),
    certidao({ id: 'protesto', nome: 'Certidão de Protesto', orgao: 'CENPROT', emitida_em: '2026-11-01', valida_ate: '2026-12-20' }),
  ];
  const proposta = paginaDaProposta('cliente', negocio({ certidoes }), BASE, '2026-12-21');
  assert.ok(proposta.tipo === 'proposta');
  assert.deepEqual(
    proposta.certidoes.map((g) => [g.titulo, g.certidoes.map((c) => c.id)]),
    [['Dos compradores', ['c1', 'protesto']], ['Do imóvel', ['onus']]],
  );
  const [trabalhista, protesto] = proposta.certidoes[0].certidoes;
  assert.deepEqual(trabalhista, {
    id: 'c1',
    titulo: 'Certidão de Ações Trabalhistas',
    origem: 'Tribunal Superior do Trabalho (TST) · JOAO DA SILVA',
    resumo: 'Negativa · emitida em 19/12/2026',
    validade: 'Vale até 17/01/2027',
    vencida: false,
    href: `${BASE}/certidao/c1`,
  });
  assert.equal(protesto.validade, 'Venceu em 20/12/2026');
  assert.equal(protesto.vencida, true);
  const [onus] = proposta.certidoes[1].certidoes;
  assert.equal(onus.origem, null);
  assert.equal(onus.resumo, 'emitida em 19/12/2026');
  assert.equal(onus.validade, null);
});

test('a certidão vale até o fim do último dia', () => {
  const proposta = paginaDaProposta('cliente', negocio({ certidoes: [certidao({ valida_ate: '2026-12-21' })] }), BASE, '2026-12-21');
  assert.ok(proposta.tipo === 'proposta');
  assert.equal(proposta.certidoes[0].certidoes[0].vencida, false);
});

test('só o cliente abre certidão, e só uma que a Dash mandou', () => {
  const n = negocio({ certidoes: [certidao()] });
  assert.equal(certidaoLiberada('cliente', n, 'c1'), true);
  for (const papel of ['convidado', 'convite'] as const) assert.equal(certidaoLiberada(papel, n, 'c1'), false, papel);
  for (const id of ['c2', '', 'C1', '../c1']) assert.equal(certidaoLiberada('cliente', n, id), false, id);
  assert.equal(certidaoLiberada('cliente', negocio(), 'c1'), false);
  assert.equal(certidaoLiberada('cliente', negocio({ estado: 'arquivadas', certidoes: [certidao()] }), 'c1'), false);
  assert.equal(certidaoLiberada('cliente', null, 'c1'), false);
});

test('o pedido de abertura é um arquivo ou uma certidão, nunca os dois', () => {
  assert.deepEqual(lerPedido({ arquivo: 'proposta' }), { arquivo: 'proposta' });
  assert.deepEqual(lerPedido({ certidao: 'c1' }), { certidao: 'c1' });
  assert.equal(lerPedido({ arquivo: 'proposta', certidao: 'c1' }), null);
  assert.equal(lerPedido({}), null);
  assert.equal(lerPedido({ certidao: 1 }), null);

  const n = negocio({ arquivos: ['proposta'], certidoes: [certidao()] });
  assert.equal(pedidoLiberado('cliente', n, { arquivo: 'proposta' }), true);
  assert.equal(pedidoLiberado('cliente', n, { certidao: 'c1' }), true);
  // O id de uma certidão não abre como arquivo, nem o nome de um arquivo como certidão.
  assert.equal(pedidoLiberado('cliente', n, { arquivo: 'c1' }), false);
  assert.equal(pedidoLiberado('cliente', n, { certidao: 'proposta' }), false);
});

test('a certidão vai à Dash pelo id, no mesmo endpoint dos arquivos', async (t) => {
  let corpo: unknown = null;
  t.mock.method(globalThis, 'fetch', (_url: string, init: RequestInit) => {
    corpo = JSON.parse(String(init.body));
    return Promise.resolve(new Response('{"url":"https://dash/certidao"}'));
  });
  process.env.DASH_API_URL = 'https://dash.exemplo';
  process.env.DASH_API_KEY = 'chave-de-teste';
  t.after(() => {
    delete process.env.DASH_API_URL;
    delete process.env.DASH_API_KEY;
  });
  assert.deepEqual(await bancoDoCliente().linkDoArquivo('token-do-cliente', { certidao: 'c1' }, '11999990000'), { url: 'https://dash/certidao' });
  assert.deepEqual(corpo, { token: 'token-do-cliente', certidao: 'c1', telefone: '11999990000' });
});

test('no lançamento não há matrícula', () => {
  const n = assinada({ tipo: 'lancamento', imovel: { codigo: null, empreendimento: 'Allegrato', unidade: 'Torre A, unidade 38' }, arquivos: ['matricula'] });
  const acompanhamento = paginaDoAcompanhamento('cliente', n, BASE);
  assert.ok(acompanhamento.tipo === 'acompanhamento');
  assert.equal(acompanhamento.imovel, 'Allegrato, Torre A, unidade 38');
  assert.deepEqual(acompanhamento.arquivos.map((a) => a.titulo), ['Contrato assinado']);
});

// --- Documentos do cliente ----------------------------------------------------

test('os documentos só aparecem quando a Dash manda, e o aviso do passo leva à lista', () => {
  const sem = paginaDoAcompanhamento('cliente', aceita({ responsavel: 'cliente' }), BASE);
  assert.ok(sem.tipo === 'acompanhamento');
  assert.equal(sem.documentos, null);
  assert.ok(sem.passos.every((p) => !p.esperaDocumentos));

  const documentos = [{ nome: 'CPF', recebido: true }, { nome: 'Holerite', recebido: false }];
  const com = paginaDoAcompanhamento('cliente', aceita({ responsavel: 'cliente', documentos }), BASE);
  assert.ok(com.tipo === 'acompanhamento');
  assert.deepEqual(com.documentos, { lista: documentos, faltam: 1, portal: null });
  assert.deepEqual(com.passos.filter((p) => p.esperaDocumentos).map((p) => p.chave), ['contrato:feitura']);
  // Com a etapa em outras mãos, o passo não cobra o cliente.
  assert.ok(passosDoAcompanhamento(aceita({ documentos })).every((p) => !p.esperaDocumentos));
});

// --- Linha do tempo da proposta -----------------------------------------------

test('a proposta segue os estados da Dash, com a contraproposta e a data', () => {
  const passos = passosDaProposta(negocio());
  assert.deepEqual(passos.map((p) => p.titulo), ['Negociação', 'Proposta enviada', 'Resposta do vendedor', 'Contrato da proposta', 'Contrato assinado']);
  assert.deepEqual(passos.map((p) => p.situacao), ['feito', 'feito', 'agora', 'falta', 'falta']);
  assert.equal(passos[0].data, '2026-11-10');
  assert.match(passos[2].nota ?? '', /^Contraproposta de R\$\s1\.950\.000$/);
  assert.equal(passos[2].data, '2026-11-14');
  assert.equal(passos[3].data, null);
  // Aceita: o contrato da proposta é o passo atual. Assinada: tudo feito, nada "agora".
  assert.deepEqual(passosDaProposta(aceita()).map((p) => p.situacao), ['feito', 'feito', 'feito', 'agora', 'falta']);
  assert.deepEqual(passosDaProposta(assinada()).map((p) => p.situacao), ['feito', 'feito', 'feito', 'feito', 'feito']);
});

// --- Acompanhamento ---------------------------------------------------------

/** Os títulos dos passos atuais: tem que haver sempre um, e só um. */
const atuais = (n: NegocioDoCliente) => passosDoAcompanhamento(n).filter((p) => p.situacao === 'agora').map((p) => p.titulo);

test('pronto à vista: subetapas do Contrato com os nomes da Dash, como antes, e "Agora está com" no passo atual', () => {
  const passos = passosDoAcompanhamento(aceita(A_VISTA));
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
  assert.equal(passos[3].nota, null);
  assert.deepEqual(passos.map((p) => p.situacao), ['feito', 'feito', 'agora', 'falta', 'falta', 'falta', 'falta', 'falta', 'falta']);
  const atual = passos[2];
  assert.equal(atual.comQuem, 'Agora está com a Lotus.');
  assert.equal(atual.previsto, '2026-12-02');
  assert.ok(passos.filter((p) => p.situacao !== 'agora').every((p) => p.comQuem === null && p.previsto === null));
  // Subetapa escrita de outro jeito na Dash ainda acha o passo.
  for (const subetapa of ['em analise', 'em-analise']) assert.deepEqual(atuais(assinada({ ...A_VISTA, subetapa })), ['Contrato · Em análise'], subetapa);
  assert.equal(passosDoAcompanhamento(aceita({ subetapa: 'due-diligence' }))[1].situacao, 'agora');
});

test('pronto financiado: os 5 passos do banco no lugar do "Em análise", na ordem do card do Jurídico', () => {
  assert.deepEqual(passosDoAcompanhamento(aceita()).map((p) => [p.titulo, p.nota]), [
    ['Proposta aceita', null],
    ['Contrato · Due diligence', 'Conferência dos documentos e das certidões'],
    ['Contrato · Feitura', 'Redação e assinatura do contrato'],
    ['Contrato · Aprovação de crédito', 'O banco analisa o seu crédito'],
    ['Contrato · Avaliação do banco', 'O banco avalia o imóvel'],
    ['Contrato · Conformidade', 'O banco confere os documentos antes do contrato'],
    ['Contrato · Assinatura no banco', 'Assinatura do contrato de financiamento'],
    ['Contrato · Liberação do recurso', 'O banco libera o valor financiado'],
    ['Contrato · ITBI', 'Imposto de transmissão'],
    ['Contrato · Escritura', null],
    ['Contrato · Registro', 'Registro na matrícula'],
    ['Compra concluída', null],
    ['Pós-vendas · Relacionamento', null],
  ]);
});

test('cada título do banco que a Dash manda vira o seu passo, antes e depois da assinatura', () => {
  const doBanco = [
    ['Em análise · Aprovação de crédito', 'Contrato · Aprovação de crédito'],
    ['Em análise · Avaliação do banco', 'Contrato · Avaliação do banco'],
    ['Em análise · Conformidade', 'Contrato · Conformidade'],
    ['Em análise · Assinatura', 'Contrato · Assinatura no banco'],
    ['Em análise · Liberação do recurso', 'Contrato · Liberação do recurso'],
  ];
  for (const [subetapa, noSite] of doBanco) {
    assert.deepEqual(atuais(aceita({ subetapa })), [noSite], `contrato: ${subetapa}`);
    assert.deepEqual(atuais(assinada({ subetapa })), [noSite], `assinadas: ${subetapa}`);
  }
});

test('título sem passo no site: antes da assinatura, a Due diligence; depois, o passo que vem depois da Feitura', () => {
  // No financiado, a Dash nunca manda o "Em análise" sozinho.
  for (const subetapa of [null, 'Conferência', 'Em análise']) {
    assert.deepEqual(atuais(aceita({ subetapa })), ['Contrato · Due diligence'], `financiado, contrato: ${subetapa}`);
    assert.deepEqual(atuais(assinada({ subetapa })), ['Contrato · Aprovação de crédito'], `financiado, assinadas: ${subetapa}`);
  }
  for (const subetapa of [null, 'Conferência', 'Em análise · Avaliação do banco']) {
    assert.deepEqual(atuais(aceita({ ...A_VISTA, subetapa })), ['Contrato · Due diligence'], `à vista, contrato: ${subetapa}`);
    assert.deepEqual(atuais(assinada({ ...A_VISTA, subetapa })), ['Contrato · Em análise'], `à vista, assinadas: ${subetapa}`);
  }
});

test('a data de cada passo feito: a aceitação e a assinatura vêm da proposta; as outras, só se a Dash mandar', () => {
  const datas = (n: NegocioDoCliente) => passosDoAcompanhamento(n).slice(0, 4).map((p) => p.data);
  assert.deepEqual(datas(aceita()), ['2026-11-16', null, null, null]);
  assert.deepEqual(datas(assinada()), ['2026-11-16', null, '2026-11-28', null]);
  // A data que a Dash manda vale mais que a da proposta.
  assert.deepEqual(datas(assinada({ subetapas_concluidas: { 'Due Diligence': '2026-11-20', Feitura: '2026-11-27' } })), ['2026-11-16', '2026-11-20', '2026-11-27', null]);
});

test('as datas do banco e da "Compra concluída", que é a do Registro; título que o cliente não vê não leva data', () => {
  const subetapas_concluidas = {
    'Em negociação': '2026-11-15',
    'Due diligence': '2026-11-20',
    'Em análise · Aprovação de crédito': '2026-12-01',
    'Em análise · Avaliação do banco': '2026-12-03',
    'Em análise · Conformidade': '2026-12-05',
    'Em análise · Assinatura': '2026-12-08',
    'Em análise · Liberação do recurso': '2026-12-10',
    ITBI: '2026-12-12',
    Escritura: '2026-12-15',
    Registro: '2026-12-20',
    'Aguardando o pagamento': '2026-12-22',
    'Titularidades e chaves': '2026-12-23',
  };
  const passos = passosDoAcompanhamento(assinada({ etapa: 'pos_vendas', subetapa: 'Relacionamento', subetapas_concluidas }));
  assert.deepEqual(passos.map((p) => [p.titulo, p.data]), [
    ['Proposta aceita', '2026-11-16'],
    ['Contrato · Due diligence', '2026-11-20'],
    ['Contrato · Feitura', '2026-11-28'],
    ['Contrato · Aprovação de crédito', '2026-12-01'],
    ['Contrato · Avaliação do banco', '2026-12-03'],
    ['Contrato · Conformidade', '2026-12-05'],
    ['Contrato · Assinatura no banco', '2026-12-08'],
    ['Contrato · Liberação do recurso', '2026-12-10'],
    ['Contrato · ITBI', '2026-12-12'],
    ['Contrato · Escritura', '2026-12-15'],
    ['Contrato · Registro', '2026-12-20'],
    ['Compra concluída', '2026-12-20'],
    ['Pós-vendas · Relacionamento', null],
  ]);
  // Sem a data do Registro, a compra concluída fica sem data.
  const semRegistro = passosDoAcompanhamento(assinada({ etapa: 'a_receber', subetapa: 'Aguardando o pagamento', subetapas_concluidas: { Escritura: '2026-12-15' } }));
  assert.equal(semRegistro.find((p) => p.chave === 'compra_concluida')?.data, null);
});

test('passo feito sem data na Dash fica sem data, e o atual nunca leva data', () => {
  const passos = passosDoAcompanhamento(assinada({ subetapa: 'Em análise · Conformidade', subetapas_concluidas: { 'Em análise · Conformidade': '2026-12-05' } }));
  assert.deepEqual(passos.slice(0, 6).map((p) => [p.situacao, p.data]), [
    ['feito', '2026-11-16'],
    ['feito', null],
    ['feito', '2026-11-28'],
    ['feito', null],
    ['feito', null],
    ['agora', null],
  ]);
});

test('lançamento: a data do Termo de comissionamento é a do "Contrato" e a da "Compra concluída"', () => {
  const lancamento = (n: Partial<NegocioDoCliente>) => passosDoAcompanhamento(assinada({ tipo: 'lancamento', ...A_VISTA, ...n })).map((p) => [p.titulo, p.situacao, p.data]);
  const subetapas_concluidas = { 'Em negociação': '2026-11-15', 'Termo de comissionamento': '2026-11-30', 'Aguardando a construtora': '2026-12-10' };
  assert.deepEqual(lancamento({ etapa: 'recebido', subetapa: 'Comissão recebida', subetapas_concluidas }), [
    ['Proposta aceita', 'feito', '2026-11-16'],
    ['Contrato', 'feito', '2026-11-30'],
    ['Compra concluída', 'feito', '2026-11-30'],
    ['Pós-vendas · Relacionamento', 'falta', null],
  ]);
  // Sem a data do Termo, nem o Contrato nem a compra concluída têm data.
  assert.deepEqual(lancamento({ etapa: 'a_receber', subetapa: 'Aguardando a construtora', subetapas_concluidas: {} }).map((p) => p[2]), ['2026-11-16', null, null, null]);
});

test('todo título que a Dash manda, nos 3 caminhos, deixa um passo atual (ou a compra concluída feita)', () => {
  const titulos: [EtapaDoJuridico, string][] = [
    ['proposta_aceita', 'Em negociação'],
    ...['Due diligence', 'Feitura', 'Em análise', 'ITBI', 'Escritura', 'Registro', 'Termo de comissionamento', 'Desconhecido'].map((t): [EtapaDoJuridico, string] => ['contrato', t]),
    ...['Aprovação de crédito', 'Avaliação do banco', 'Conformidade', 'Assinatura', 'Liberação do recurso'].map((t): [EtapaDoJuridico, string] => ['contrato', `Em análise · ${t}`]),
    ['a_receber', 'Aguardando o pagamento'],
    ['a_receber', 'Aguardando a construtora'],
    ['recebido', 'Titularidades e chaves'],
    ['recebido', 'Comissão recebida'],
    ['pos_vendas', 'Relacionamento'],
  ];
  const caminhos: Partial<NegocioDoCliente>[] = [A_VISTA, { com_financiamento: true }, { tipo: 'lancamento', ...A_VISTA }];
  for (const [etapa, subetapa] of titulos) {
    for (const caminho of caminhos) {
      for (const n of [aceita({ ...caminho, etapa, subetapa }), assinada({ ...caminho, etapa, subetapa })]) {
        const passos = passosDoAcompanhamento(n);
        const situacoes = passos.map((p) => p.situacao);
        const concluida = passos.find((p) => p.chave === 'compra_concluida')?.situacao === 'feito';
        assert.equal(situacoes.filter((s) => s === 'agora').length, ['a_receber', 'recebido'].includes(etapa) ? 0 : 1, `${n.tipo} ${n.com_financiamento} ${n.estado} ${subetapa}`);
        assert.ok(situacoes.includes('agora') || concluida, `${n.tipo} ${n.estado} ${subetapa}`);
      }
    }
  }
});

test('aceita e ainda em "Proposta aceita" no Jurídico (ou sem etapa): o atual é o primeiro passo do contrato', () => {
  for (const n of [aceita({ etapa: 'proposta_aceita', subetapa: 'Em negociação' }), aceita({ etapa: null, subetapa: null })]) {
    const passos = passosDoAcompanhamento(n);
    assert.equal(passos[0].situacao, 'feito');
    assert.equal(passos[1].situacao, 'agora');
  }
});

test('lançamento: o Termo de comissionamento aparece só como "Contrato"', () => {
  const passos = passosDoAcompanhamento(aceita({ tipo: 'lancamento', subetapa: 'Termo de comissionamento', responsavel: 'construtora' }));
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
