// Run with: npm test   (checks the game rules and the SDK decoding, no camera needed)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { newGame, addReading, step, rainStrength } = require('../src/rain');
const { newestStableRate, makeChestScaler } = require('../src/breath');
const { decodeMetrics, presage } = require('@smartspectra/node-sdk/messages');

test('slow breathing makes more rain than fast breathing', () => {
  assert.equal(rainStrength(20), 0);
  assert.equal(rainStrength(8), 1);
  assert.equal(rainStrength(3), 1); // slower than calm gives no extra
  assert.equal(rainStrength(null), 0);
});

test('calm breathing finishes the game', () => {
  const game = newGame();
  for (let i = 0; i < 2000 && !game.finished; i++) { addReading(game, 8); step(game, 0.1); }
  assert.ok(game.finished);
});

test('losing the reading stops the rain but keeps the grass', () => {
  const game = newGame();
  for (let i = 0; i < 300; i++) { addReading(game, 9); step(game, 0.1); }
  for (let i = 0; i < 300; i++) step(game, 0.1);
  assert.ok(game.rain < 0.01);
  assert.ok(game.green > 0.2);
});

test('a real SDK message is decoded, and shaky readings are ignored', () => {
  const Metrics = presage.smartspectra.Metrics;
  const bytes = Metrics.encode({ breathing: { rate: [
    { value: 12, stable: true, confidence: 80, timestamp: 1 },
    { value: 31, stable: false, confidence: 5, timestamp: 2 },
  ] } }).finish();
  assert.equal(newestStableRate(decodeMetrics(bytes)), 12);
});

test('chest movement becomes a number from 0 to 1', () => {
  const scale = makeChestScaler();
  scale(-4); assert.equal(scale(6), 1); assert.equal(scale(1), 0.5);
});
