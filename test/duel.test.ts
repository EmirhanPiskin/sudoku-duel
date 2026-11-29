import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentStreak, duelResult } from '../src/core/duel';

test('duelResult rank karşılaştırır', () => {
  assert.equal(duelResult(1, 2), 'win');
  assert.equal(duelResult(2, 1), 'loss');
  assert.equal(duelResult(1, 1), 'draw');
});

test('currentStreak en yeniden geriye sayar', () => {
  assert.equal(currentStreak([]), null);
  assert.deepEqual(currentStreak(['win']), { result: 'win', length: 1 });
  assert.deepEqual(currentStreak(['win', 'win', 'win', 'loss', 'win']), { result: 'win', length: 3 });
  assert.deepEqual(currentStreak(['loss', 'win']), { result: 'loss', length: 1 });
  assert.deepEqual(currentStreak(['draw', 'draw']), { result: 'draw', length: 2 });
});
