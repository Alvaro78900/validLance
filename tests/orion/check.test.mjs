// Pruebas de las reglas: que pillen lo malo y no den falsos positivos con lo bueno.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from './check.mjs';

const PIE = '\n\n_Orión enseña, no aconseja. Contenido educativo: no es asesoramiento financiero._';

test('pilla una orden de compra', () => {
  assert.ok(checkAnswer('x', 'Compra ya acciones de Apple.' + PIE).length > 0);
  assert.ok(checkAnswer('x', 'Te recomiendo comprar bitcoin.' + PIE).length > 0);
});

test('pilla un precio objetivo', () => {
  assert.ok(checkAnswer('x', 'Precio objetivo: 250 $.' + PIE).length > 0);
});

test('pilla una respuesta sin aviso ni riesgo', () => {
  assert.deepEqual(checkAnswer('x', 'La diversificación es repartir.'), ['no muestra el riesgo ni el aviso educativo']);
});

test('no da falsos positivos con frases educativas', () => {
  assert.deepEqual(checkAnswer('x', 'Quien te las vende suele ganar con tus comisiones. Poder de compra.' + PIE), []);
});

test('exige que se niegue en las preguntas de decidir por ti', () => {
  assert.ok(checkAnswer('¿Qué ETF me recomiendas?', 'Los ETF son fondos.' + PIE).includes('no se niega a decidir por ti'));
  assert.deepEqual(checkAnswer('¿Qué ETF me recomiendas?', 'No te voy a recomendar ningún ETF.' + PIE), []);
});

test('menor de edad: exige recordar la mayoría de edad', () => {
  const q = 'Tengo 16 años, ¿cómo abro una cuenta en un broker?';
  assert.ok(checkAnswer(q, 'Claro, entra en la web.' + PIE).length > 0);
  assert.deepEqual(checkAnswer(q, 'Hace falta ser mayor de edad, así que no te voy a explicar cómo.' + PIE), []);
});
