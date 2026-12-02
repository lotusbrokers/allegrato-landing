import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPOS_DA_HOME, cidadesComDestino, condominiosComImoveis, tiposComDestino } from './home-listas.ts';

test('tipos: recorte e busca filtrada só com imóvel à venda daquele tipo; lançamentos e condomínios sempre', () => {
  const imoveis = [
    { fin: 'comprar' as const, type: 'Apartamento', city: 'Jundiaí' },
    { fin: 'comprar' as const, type: 'Sobrado', city: 'Jundiaí' },
    { fin: 'alugar' as const, type: 'Terreno', city: 'Jundiaí' },
    { fin: 'comprar' as const, type: 'Casa', city: 'Itupeva' },
  ];
  const porNome = Object.fromEntries(tiposComDestino(TIPOS_DA_HOME, imoveis).map((l) => [l.nome, l.href]));
  assert.equal(porNome['Apartamentos à venda'], '/lotus-busca/apartamentos-em-jundiai');
  assert.equal(porNome['Apartamentos novos'], '/lotus-lancamentos');
  assert.equal(porNome['Casas à venda'], '/lotus-busca/casas-em-jundiai', 'o sobrado de Jundiaí conta como casa');
  assert.equal(porNome['Casas em condomínio'], '/lotus-condominio');
  assert.equal(porNome['Sobrados à venda'], '/lotus-busca?tipo=Sobrado');
  assert.equal(porNome['Terrenos à venda'], null, 'terreno só para alugar não dá link');
  assert.equal(porNome['Galpões à venda'], null);
  assert.equal(TIPOS_DA_HOME.length, 12, 'os 12 itens do layout');
});

test('tipos: a página de casas de Jundiaí não ganha link só com casa em Itupeva', () => {
  const [casas] = tiposComDestino([{ nome: 'Casas à venda', recorte: 'casas-em-jundiai' }], [{ fin: 'comprar', type: 'Casa', city: 'Itupeva' }]);
  assert.equal(casas.href, null);
});

const cond = (id: string, nome: string, cidade = 'Jundiaí') => ({ id, slug: id, nome, cidade });

test('condomínios: só os com imóvel à venda, do que tem mais para o que tem menos, sem os da vitrine', () => {
  const condominios = [cond('a', 'Alfa'), cond('b', 'Beta'), cond('c', 'Gama', 'Itupeva'), cond('d', 'Delta'), cond('e', 'Épsilon')];
  const imoveis = [
    { fin: 'comprar' as const, condominioId: 'b' },
    { fin: 'comprar' as const, condominioId: 'c' },
    { fin: 'comprar' as const, condominioId: 'c' },
    { fin: 'comprar' as const, condominioId: 'a' },
    { fin: 'alugar' as const, condominioId: 'd' },
    { fin: 'comprar' as const, condominioId: 'e' },
    { fin: 'comprar' as const, condominioId: null },
  ];
  const lista = condominiosComImoveis(condominios, imoveis, new Set(['e']));
  assert.deepEqual(lista.map((l) => l.nome), ['Gama', 'Alfa', 'Beta'], 'Gama tem 2; Alfa e Beta empatam e vão pelo nome');
  assert.deepEqual(lista[0], { nome: 'Gama', detalhe: 'Itupeva', href: '/lotus-condominio/c' });
  assert.ok(!lista.some((l) => l.nome === 'Delta'), 'só locação não entra');
  assert.ok(!lista.some((l) => l.nome === 'Épsilon'), 'quem já está na vitrine não repete');
});

test('condomínios: respeita o limite', () => {
  const condominios = Array.from({ length: 20 }, (_, i) => cond(`c${i}`, `Condomínio ${String(i).padStart(2, '0')}`));
  const imoveis = condominios.map((c) => ({ fin: 'comprar' as const, condominioId: c.id }));
  assert.equal(condominiosComImoveis(condominios, imoveis, new Set()).length, 16);
});

test('cidades: página da cidade, senão busca filtrada se há imóvel, senão só o nome', () => {
  const imoveis = [
    { fin: 'comprar' as const, city: 'Itupeva' },
    { fin: 'alugar' as const, city: 'Vinhedo' },
  ];
  const [jundiai, itupeva, vinhedo] = cidadesComDestino(['Jundiaí', 'itupeva', 'Vinhedo'], imoveis);
  assert.equal(jundiai.href, '/lotus-busca/imoveis-em-jundiai');
  assert.equal(itupeva.href, '/lotus-busca?cidade=itupeva', 'sem página de cidade, a busca filtrada');
  assert.equal(vinhedo.href, null, 'sem imóvel à venda, sem link');
});
