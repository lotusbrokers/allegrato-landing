// Recortes da busca (lib/recortes-busca.ts): quem entra em "casas em Jundiaí".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECORTES_DA_BUSCA, frasesDaFaixaDePreco, imoveisDoRecorte, paginaDaCidade, recorteDaBusca, recortesDaCidade } from './recortes-busca.ts';

const imovel = (codigo: string, type: string, city: string, fin: 'comprar' | 'alugar' = 'comprar') => ({ codigo, type, city, fin });

test('casas em Jundiaí: casa, sobrado e casa em condomínio da cidade, só à venda', () => {
  const jundiai = recorteDaBusca('casas-em-jundiai');
  assert.ok(jundiai);
  const lista = [
    imovel('CA1', 'Casa', 'Jundiaí'),
    imovel('SO1', 'Sobrado', 'Jundiaí'),
    imovel('CC1', 'Casa em Condomínio', 'JUNDIAI'),
    imovel('AP1', 'Apartamento', 'Jundiaí'),
    imovel('TE1', 'Terreno', 'Jundiaí'),
    imovel('CA2', 'Casa', 'Itupeva'),
    imovel('CA3', 'Casa', 'Jundiaí', 'alugar'),
  ];
  assert.deepEqual(imoveisDoRecorte(lista, jundiai).map((i) => i.codigo), ['CA1', 'SO1', 'CC1']);
});

test('casas em Itupeva não pega as de Jundiaí', () => {
  const itupeva = recorteDaBusca('casas-em-itupeva');
  assert.ok(itupeva);
  assert.deepEqual(
    imoveisDoRecorte([imovel('CA1', 'Casa', 'Jundiaí'), imovel('CA2', 'Casa', 'Itupeva')], itupeva).map((i) => i.codigo),
    ['CA2'],
  );
});

test('apartamentos em Jundiaí: apartamento e cobertura da cidade, só à venda', () => {
  const aptos = recorteDaBusca('apartamentos-em-jundiai');
  assert.ok(aptos);
  const lista = [
    imovel('AP1', 'Apartamento', 'Jundiaí'),
    imovel('AP2', 'COBERTURA', 'Jundiai'),
    imovel('CA1', 'Casa', 'Jundiaí'),
    imovel('AP3', 'Apartamento', 'Itupeva'),
    imovel('AP4', 'Apartamento', 'Jundiaí', 'alugar'),
  ];
  assert.deepEqual(imoveisDoRecorte(lista, aptos).map((i) => i.codigo), ['AP1', 'AP2']);
});

test('imóveis em Jundiaí: todos os tipos da cidade, só à venda', () => {
  const todos = recorteDaBusca('imoveis-em-jundiai');
  assert.ok(todos);
  const lista = [
    imovel('AP1', 'Apartamento', 'Jundiaí'),
    imovel('CA1', 'Casa', 'JUNDIAI'),
    imovel('SO1', 'Sobrado', 'Jundiaí'),
    imovel('TE1', 'Terreno', 'Jundiaí'),
    imovel('AP2', 'Apartamento', 'Itupeva'),
    imovel('CA2', 'Casa', 'Jundiaí', 'alugar'),
  ];
  assert.deepEqual(imoveisDoRecorte(lista, todos).map((i) => i.codigo), ['AP1', 'CA1', 'SO1', 'TE1']);
});

test('a página da cidade é o recorte sem lista de tipos', () => {
  assert.equal(paginaDaCidade('Jundiaí')?.slug, 'imoveis-em-jundiai');
  assert.equal(paginaDaCidade('jundiai')?.slug, 'imoveis-em-jundiai');
  // Itupeva só tem "Casas à venda": a trilha do imóvel segue para a busca geral.
  assert.equal(paginaDaCidade('Itupeva'), undefined);
  assert.equal(paginaDaCidade(null), undefined);
});

test('o guia de bairro acha os recortes da própria cidade, com ou sem acento', () => {
  const slugs = (cidade: string | null) => recortesDaCidade(cidade).map((r) => r.slug);
  assert.deepEqual(slugs('Jundiaí'), ['imoveis-em-jundiai', 'casas-em-jundiai', 'apartamentos-em-jundiai']);
  assert.deepEqual(slugs('JUNDIAI'), ['imoveis-em-jundiai', 'casas-em-jundiai', 'apartamentos-em-jundiai']);
  assert.deepEqual(slugs('Itupeva'), ['casas-em-itupeva']);
  assert.deepEqual(slugs('Campinas'), []);
  assert.deepEqual(slugs(''), []);
  assert.deepEqual(slugs(null), []);
});

test('slug desconhecido não é recorte, e os slugs não se repetem', () => {
  assert.equal(recorteDaBusca('apartamentos-em-marte'), undefined);
  const slugs = RECORTES_DA_BUSCA.map((r) => r.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
});

test('faixa de preço: sai dos anúncios da página e some quando nenhum tem preço', () => {
  const casa = ['casa', 'casas'] as const;
  assert.equal(frasesDaFaixaDePreco([], 'Itupeva', casa), null);
  assert.equal(frasesDaFaixaDePreco([0, Number.NaN], 'Itupeva', casa), null, 'sem preço não é preço zero');
  const uma = frasesDaFaixaDePreco([0, 790000], 'Itupeva', casa) ?? '';
  assert.ok(uma.includes('tem 1 casa à venda em Itupeva com preço anunciado: R$ 790.000.'), uma);
  const varias = frasesDaFaixaDePreco([1250000, 640000.4, 980000], 'Itupeva', casa) ?? '';
  assert.ok(varias.includes('tem 3 casas à venda em Itupeva com preço anunciado, de R$ 640.000 a R$ 1.250.000.'), varias);
  const iguais = frasesDaFaixaDePreco([500000, 500000], 'Itupeva', casa) ?? '';
  assert.ok(iguais.includes('a R$ 500.000 cada.'), iguais);
});

test('texto da cidade: casas em Itupeva tem de 300 a 400 palavras sem contar a frase do preço', () => {
  const sobre = recorteDaBusca('casas-em-itupeva')?.sobre;
  assert.ok(sobre, 'casas em Itupeva precisa do texto');
  const palavras = [sobre.titulo, ...sobre.paragrafos].join(' ').split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p));
  assert.ok(palavras.length >= 300 && palavras.length <= 400, `${palavras.length} palavras`);
});
