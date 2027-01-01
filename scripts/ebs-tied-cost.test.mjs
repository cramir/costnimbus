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
  for (const [size, throughput, hours, expected] of cases) {
    const r = target.estimateEbsCosts(size, 100, throughput, 1, hours);
    const gp2 = r.costs.find(v => v.key === 'gp2');
    const gp3 = r.costs.find(v => v.key === 'gp3');
    assert.strictEqual(Math.sign(target.savingsPercent(gp2.total, gp3.total)), expected);
    // gp2 can reach these throughput targets only by bursting on these tiny volumes.
    assert.strictEqual(gp2.match, 'does-not-meet');
    assert.strictEqual(r.gp3VsGp2Savings, 0);
    assert.strictEqual(r.gp3VsGp2AnnualSavings, 0);
  }
});
