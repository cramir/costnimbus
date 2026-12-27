import assert from 'node:assert/strict';
import test from 'node:test';
import * as target from '../src/app/calculators/ebs-storage/pricing.ts';

const cases = [
  [
    1,
    126,
    1,
    -1
  ],
  [
    2,
    126,
    1,
    0
  ],
  [
    3,
    126,
    1,
    1
  ],
  [
    2,
    127,
    730,
    -1
  ],
  [
    4,
    127,
    100,
    0
  ],
  [
    4,
    127,
    730,
    0
  ],
  [
    5,
    128,
    365,
    -1
  ],
  [
    6,
    128,
    365,
    0
  ],
  [
    6,
    128,
    729,
    0
  ],
  [
    7,
    128,
    365,
    1
  ]
];

test('Suppress false gp3 savings on exact cost ties', () => {
  for (const row of cases) {
    const actual = (() => {
    const r = target.estimateEbsCosts(row[0], 100, row[1], 1, row[2]);
    const pct = r.gp3VsGp2Savings;
    const annual = r.gp3VsGp2AnnualSavings;
    if (pct > 0 && annual > 0) return 1;
    if (pct < 0 && annual === 0) return -1;
    if (pct === 0 && annual === 0) return 0;
    return null;
  })();
    assert.strictEqual(actual, row.at(-1), 'Regression mismatch');
  }
});
