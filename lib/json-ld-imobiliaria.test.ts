import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSON_LD_IMOBILIARIA, comJsonLdDaImobiliaria } from './json-ld-imobiliaria';
import { LANDINGS_HTML } from './landings';

const ID = JSON_LD_IMOBILIARIA['@id'];

const blocosJsonLd = (html: string) =>
  [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

for (const slug of LANDINGS_HTML) {
  test(`schema da imobiliária: /${slug} descreve a Lotus uma vez só, dentro do <head>`, () => {
    const html = comJsonLdDaImobiliaria(readFileSync(`public/${slug}/index.html`, 'utf8'));
    const imobiliaria = blocosJsonLd(html).filter((b) => b['@id'] === ID);
    assert.equal(imobiliaria.length, 1);
    assert.equal(imobiliaria[0]['@type'], 'RealEstateAgent');
    assert.ok(html.indexOf(`"@id":"${ID}"`) < html.indexOf('<body'), 'o bloco tem de ficar antes do <body>');
  });

  test(`schema da imobiliária: /${slug} não repete os dados da Lotus dentro do empreendimento`, () => {
    // Citada dentro do empreendimento, a Lotus é só o @id: dados repetidos
    // viram uma segunda empresa para o Google.
    const html = readFileSync(`public/${slug}/index.html`, 'utf8');
    for (const bloco of blocosJsonLd(html)) {
      if (bloco.broker) assert.equal(bloco.broker['@id'], ID);
    }
  });
}

test('schema da imobiliária: página sem <head> volta igual', () => {
  assert.equal(comJsonLdDaImobiliaria('<p>oi</p>'), '<p>oi</p>');
});
