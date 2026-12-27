import assert from 'node:assert/strict';
import test from 'node:test';
import * as target from '../src/app/calculators/nat-gateway/pricing.ts';

const cases = [
  [
    0,
    0,
    0,
    true
  ],
  [
    50,
    25,
    25,
    true
  ],
  [
    50,
    25,
    26,
    false
  ],
  [
    -1,
    10,
    10,
    false
  ],
  [
    10,
    -1,
    10,
    false
  ],
  [
    10,
    10,
    -1,
    false
  ],
  [
    0,
    0,
    100,
    true
  ],
  [
    100,
    0,
    0,
    true
  ],
  [
    101,
    0,
    0,
    false
  ],
  [
    34,
    33,
    33,
    true
  ]
];

test('Withhold NAT savings for impossible traffic shares', () => {
  for (const row of cases) {
    const actual = (() => {
    const r = target.estimateNatCosts({dataGB:100,azCount:1,hoursMonth:10,remainingGatewayHours:1,
      s3Traffic:row[0],dynTraffic:row[1],otherEndpointTraffic:row[2]});
    if (r.optimizedMonthly === null && r.savings === null && r.savingsPercent === null) return false;
    return Number.isFinite(r.optimizedMonthly) && Number.isFinite(r.savings) ? true : null;
  })();
    assert.strictEqual(actual, row.at(-1), 'Regression mismatch');
  }
  const verify = passed => assert.ok(passed, 'Regression mismatch');
  const estimate = (s3Traffic, dynTraffic, otherEndpointTraffic) =>
    target.estimateNatCosts({dataGB:200, azCount:2, hoursMonth:10, remainingGatewayHours:0,
      s3Traffic, dynTraffic, otherEndpointTraffic});
  for (const shares of [[50,25,26], [-1,1,100], [101,0,0], [1,NaN,0], [0,0,Infinity], [50,50,1e-11]]) {
    const r = estimate(...shares);
    verify(!r.natRetired && r.currentMonthly > 0 && r.remainingPct === 100);
    verify(typeof r.sharesError === 'string' && r.hoursError === r.sharesError);
    verify([r.savings,r.savingsPercent,r.optimizedMonthly,r.retainedNatData,r.retainedNatHours,
      r.interfaceData,r.interfaceHours].every(value => value === null));
  }
  const migrated = estimate(99.1, 0.9, 0);
  verify(migrated.natRetired && migrated.optimizedMonthly === 0 && !migrated.sharesError);
  const partial = estimate(98.9, 0, 1);
  verify(!partial.natRetired && !!partial.hoursError && !partial.sharesError);
});
