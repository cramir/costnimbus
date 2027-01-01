import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMaturityLevel, priority } from '../src/app/calculators/finops-maturity/scoring.ts';

test('each dimension gets advice for its displayed tier even near a cut-off', () => {
  for (const [score, label, tier] of [
    [1, 'Crawl', 1], [5 / 3, 'Crawl', 1], [1.75, 'Walk', 2],
    [2.5, 'Run', 3], [3.24, 'Run', 3], [3.25, 'Fly', 4], [10 / 3, 'Fly', 4],
  ]) {
    const level = getMaturityLevel(score);
    assert.equal(level.label, label);
    assert.equal(level.tier, tier);
  }
});

test('a perfect score has no improvement priority', () => {
  assert.equal(priority([{ score: 4 }, { score: 4 }]), undefined);
  assert.equal(priority([{ score: 4 }, { score: 3 }]).score, 3);
});
