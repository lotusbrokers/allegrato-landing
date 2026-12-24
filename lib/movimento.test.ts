import assert from 'node:assert/strict';
import { entreParadas, numeroNoCaminho, parteAVista, progressoDaRolagem } from './movimento.ts';

/* Cena de 3000 px numa tela de 800: o curso é de 2200 px. */
assert.equal(progressoDaRolagem(400, 3000, 800), 0, 'cena ainda abaixo do topo');
assert.equal(progressoDaRolagem(0, 3000, 800), 0);
assert.equal(progressoDaRolagem(-1100, 3000, 800), 0.5);
assert.equal(progressoDaRolagem(-2200, 3000, 800), 1);
assert.equal(progressoDaRolagem(-2900, 3000, 800), 1, 'depois do fim não passa de 1');

/* Elemento que cabe na tela não tem curso: vale 0 até o topo dele passar. */
assert.equal(progressoDaRolagem(10, 500, 800), 0);
assert.equal(progressoDaRolagem(-10, 500, 800), 1);
assert.equal(progressoDaRolagem(-10, 800, 800), 1);

/* Cena que cabe na tela: vale a fração dela. Mais alta que a tela: a fração da tela. */
assert.equal(parteAVista(0.6, 400, 800), 0.6);
assert.equal(parteAVista(0.6, 800, 800), 0.6);
assert.equal(parteAVista(0.6, 1600, 800), 0.3, 'metade da cena enche a tela');

/* Cena de paradas: descansa perto de cada uma e anda no meio do caminho. */
assert.equal(entreParadas(0), 0);
assert.equal(entreParadas(1.2), 1, 'ainda parada na 1');
assert.equal(entreParadas(1.5), 1.5);
assert.equal(entreParadas(1.8), 2, 'já parada na 2');
assert.equal(entreParadas(4), 4, 'a última parada não passa dela');

/* A contagem escreve o número como ele está na página, com as mesmas casas. */
assert.equal(numeroNoCaminho('104', 0), '0');
assert.equal(numeroNoCaminho('104', 0.5), '52');
assert.equal(numeroNoCaminho('7.285', 0.5), '3.643');
assert.equal(numeroNoCaminho('5,60', 0), '0,00');
assert.equal(numeroNoCaminho('5,60', 0.5), '2,80');
assert.equal(numeroNoCaminho('7.285', 1), '7.285', 'no fim volta o texto da página, sem mudar nada');
