import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateNatCosts } from '../src/app/calculators/nat-gateway/pricing.ts';

const defaults = {
  dataGB: 10_000, azCount: 3, hoursMonth: 730,
  s3Traffic: 60, dynTraffic: 15, otherEndpointTraffic: 10, retireNat: false,
};
const estimate = (changes = {}) => estimateNatCosts({ ...defaults, ...changes });
const cents = (value) => Math.round(value * 100);

test('default includes retained NAT and both interface endpoint charges', () => {
  const r = estimate();
  assert.equal(r.remainingPct, 15);
  assert.deepEqual([r.retainedNatHours, r.retainedNatData, r.interfaceHours, r.interfaceData].map(cents),
    [9855, 6750, 2190, 1000]);
  assert.deepEqual([r.currentMonthly, r.optimizedMonthly, r.savings].map(cents), [54855, 19795, 35060]);
  assert.equal(Math.round(r.savingsPercent), 64);
});

test('no traffic moved means no savings', () => {
  const r = estimate({ s3Traffic: 0, dynTraffic: 0, otherEndpointTraffic: 0 });
  assert.equal(r.savings, 0);
});

test('zero remaining traffic does not automatically retire NAT', () => {
  const r = estimate({ s3Traffic: 100, dynTraffic: 0, otherEndpointTraffic: 0 });
  assert.equal(cents(r.optimizedMonthly), 9855);
  assert.equal(r.natRetired, false);
});

test('retirement is explicit and only valid with no remaining NAT traffic', () => {
  assert.equal(estimate({ retireNat: true }).natRetired, false);
  const r = estimate({ s3Traffic: 100, dynTraffic: 0, otherEndpointTraffic: 0, retireNat: true });
  assert.equal(r.natRetired, true);
  assert.equal(r.optimizedMonthly, 0);
});

test('retiring NAT does not retire interface endpoints', () => {
  const r = estimate({ s3Traffic: 75, dynTraffic: 15, otherEndpointTraffic: 10, retireNat: true });
  assert.equal(cents(r.optimizedMonthly), 3190);
});

test('provisioned infrastructure is billed even at zero traffic', () => {
  const r = estimate({ dataGB: 0 });
  assert.equal(cents(r.optimizedMonthly), 12045);
  assert.equal(cents(r.savings), -2190);
  assert.equal(estimate({ dataGB: 0, hoursMonth: 0 }).savingsPercent, 0);
});
