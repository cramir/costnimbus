import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INSTANCES, quote } from '../src/app/calculators/ec2-pricing/pricing.ts';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, [actual, expected].join(' vs '));
}

const micro = INSTANCES.find(i => i.name === 't3.micro');

test('EC2 list prices and optional Spot use actual running hours', () => {
  assert.equal(INSTANCES.find(i => i.name === 'c7g.xlarge').onDemand, 0.145);
  near(quote(micro, 'onDemand', 3, 730, null).monthly, 22.776);
  for (const spot of [null, NaN, 0, -1, Infinity]) {
    assert.equal(quote(micro, 'spot', 3, 730, spot), null);
  }
  near(quote(micro, 'spot', 3, 160, 0.003).monthly, 1.44);
  assert.equal(quote(micro, 'onDemand', 3, 0, null).monthly, 0);
  assert.equal(quote(micro, 'spot', 3, 0, 0.003).monthly, 0);
});

test('RI quotes preserve exact payments, signed savings and idle commitments', () => {
  const partial = quote(micro, 'ri1yrPartUp', 3, 160, null);
  near(partial.monthly, 13.539);
  assert.equal(partial.upfrontCost, 81);
  near(partial.annualSaving, 3 * 160 * 0.0104 * 12 - 162.468);
  assert.ok(partial.savings < 0);
  const idle = quote(micro, 'ri3yrAllUp', 3, 0, null);
  near(idle.monthly, 309 / 36);
  assert.equal(idle.upfrontCost, 309);
  assert.equal(idle.savings, null);
  near(idle.annualSaving, -103);
});

test('all 21 SKUs cover six Standard RI terms, even at zero hours', () => {
  assert.equal(new Set(INSTANCES.map(i => i.name)).size, 21);
  for (const inst of INSTANCES) {
    for (const years of [1, 3]) {
      for (const option of ['No', 'Part', 'All']) {
        const key = 'ri' + years + 'yr' + option + 'Up';
        const [hourly, upfront] = inst[key];
        assert.equal(upfront === 0, option === 'No');
        assert.equal(hourly === 0, option === 'All');
        for (const hours of [0, 1, 730]) {
          const result = quote(inst, key, 2, hours, null);
          near(result.rate, hourly + upfront / (8760 * years));
          near(result.annual * years, 2 * (hourly * 8760 * years + upfront));
        }
      }
    }
  }
});
