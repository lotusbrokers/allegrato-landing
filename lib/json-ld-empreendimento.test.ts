import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jsonLdDoEmpreendimento, type Empreendimento } from './json-ld-empreendimento.ts';

const BASE: Empreendimento = {
  tipo: 'ApartmentComplex',
  nome: 'Residencial Exemplo',
  caminho: '/exemplo',
  descricao: 'Apartamentos de 2 dorms em Jundiaí.',
  foto: '/exemplo/compartilhar.jpg',
  construtora: 'Construtora Exemplo',
  endereco: { rua: 'Rua A, 10', bairro: 'Centro', cidade: 'Jundiaí', cep: '13200-000' },
  unidades: 120,
  aceitaPet: true,
  lazer: ['Piscina', 'Academia'],
  plantas: [{ nome: 'Planta 2 dorms', m2: 52.5, dormitorios: 2 }],
};

test('link e foto saem com o domínio do site', () => {
  const ld = jsonLdDoEmpreendimento(BASE);
  assert.equal(ld.url, 'https://www.lotusbrokers.com.br/exemplo');
  assert.equal(ld.image, 'https://www.lotusbrokers.com.br/exemplo/compartilhar.jpg');
});

test('bairro vai junto da rua, e CEP e cidade no endereço', () => {
  assert.deepEqual(jsonLdDoEmpreendimento(BASE).address, {
    '@type': 'PostalAddress',
    streetAddress: 'Rua A, 10 - Centro',
    addressLocality: 'Jundiaí',
    addressRegion: 'SP',
    postalCode: '13200-000',
    addressCountry: 'BR',
  });
});

test('lazer, plantas e construtora no formato do schema.org', () => {
  const ld = jsonLdDoEmpreendimento(BASE);
  assert.deepEqual(ld.amenityFeature[0], { '@type': 'LocationFeatureSpecification', name: 'Piscina', value: true });
  assert.deepEqual(ld.accommodationFloorPlan?.[0], {
    '@type': 'FloorPlan',
    name: 'Planta 2 dorms',
    floorSize: { '@type': 'QuantitativeValue', value: 52.5, unitCode: 'MTK' },
    numberOfBedrooms: 2,
  });
  assert.deepEqual(ld.additionalProperty, { '@type': 'PropertyValue', name: 'Construtora', value: 'Construtora Exemplo' });
  assert.equal(ld.numberOfAccommodationUnits, 120);
  assert.equal(ld.petsAllowed, true);
});

test('o que a página não mostra fica de fora, sem valor chutado', () => {
  const ld = jsonLdDoEmpreendimento({
    ...BASE,
    endereco: { bairro: 'Medeiros', cidade: 'Jundiaí' },
    unidades: undefined,
    aceitaPet: undefined,
    plantas: undefined,
  });
  assert.deepEqual(ld.address, { '@type': 'PostalAddress', addressLocality: 'Jundiaí', addressRegion: 'SP', addressCountry: 'BR' });
  for (const campo of ['numberOfAccommodationUnits', 'petsAllowed', 'accommodationFloorPlan']) {
    assert.equal(campo in ld, false, campo);
  }
});

test('loteamento sai como Residence, sem unidades, pet nem plantas', () => {
  const ld = jsonLdDoEmpreendimento({
    tipo: 'Residence',
    nome: 'Loteamento Exemplo',
    caminho: '/loteamento-exemplo',
    descricao: 'Lotes a partir de 360 m² em Itupeva.',
    foto: '/loteamento-exemplo/a001.jpg',
    construtora: 'Loteadora Exemplo',
    endereco: { cidade: 'Itupeva' },
    lazer: ['Piscinas', 'Pet place'],
  });
  assert.equal(ld['@type'], 'Residence');
  assert.equal(ld.amenityFeature.length, 2);
  for (const campo of ['numberOfAccommodationUnits', 'petsAllowed', 'accommodationFloorPlan']) {
    assert.equal(campo in ld, false, campo);
  }
});
