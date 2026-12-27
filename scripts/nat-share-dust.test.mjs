import assert from 'node:assert/strict';
import test from 'node:test';
import * as target from '../src/app/calculators/nat-gateway/pricing.ts';

const cases = [
  [
    991,
    9,
    0,
    true
  ],
  [
    999,
    1,
    0,
    true
  ],
  [
    1000,
    0,
    0,
    true
  ],
  [
    333,
    333,
    334,
    true
  ],
  [
    999,
    0,
    1,
    true
  ],
  [
    0,
    0,
    1000,
    true
  ],
  [
    990,
    9,
    0,
    false
  ],
  [
    990,
    0,
    9,
    false
  ],
  [
    995,
    0,
    0,
    false
  ],
  [
    0,
    0,
    0,
    false
  ]
];

test('Allow NAT retirement when decimal traffic shares sum to 100', () => {
  for (const row of cases) {
    const actual = (() => {
    const r = target.estimateNatCosts({dataGB: 100, azCount: 1, hoursMonth: 100,
      s3Traffic: row[0] / 10, dynTraffic: row[1] / 10, otherEndpointTraffic: row[2] / 10,
      remainingGatewayHours: 0});
    if (r.remainingPct === 0 && r.natRetired && r.optimizedMonthly !== null && !r.hoursError) return true;
    if (r.remainingPct > 0 && !r.natRetired && r.optimizedMonthly === null && r.hoursError) return false;
    return null;
  })();
    assert.strictEqual(actual, row.at(-1), 'Regression mismatch');
  }
});
