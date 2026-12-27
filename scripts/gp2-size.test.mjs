import assert from 'node:assert/strict';
import test from 'node:test';
import * as target from '../src/app/calculators/ebs-storage/pricing.ts';

const cases = [
  [
    0,
    100,
    false
  ],
  [
    1,
    100,
    true
  ],
  [
    100,
    301,
    true
  ],
  [
    1000,
    16001,
    true
  ],
  [
    5334,
    16000,
    true
  ],
  [
    8000,
    80000,
    true
  ],
  [
    16384,
    100,
    true
  ],
  [
    16385,
    100,
    false
  ],
  [
    65536,
    100,
    false
  ]
];

test('Hide prices for unsupported gp2 sizes', () => {
  for (const row of cases) {
    const actual = (() => {
    const v = target.estimateEbsCosts(row[0], row[1], 125, 1, 730).costs.find(x => x.key === 'gp2');
    if (v.total === null && v.annual === null && v.match === 'does-not-meet') return false;
    if (Number.isFinite(v.total) && v.total > 0 && v.annual === 12 * v.total) return true;
    return null;
  })();
    assert.strictEqual(actual, row.at(-1), 'Regression mismatch');
  }
});
