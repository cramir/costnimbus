import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backblazeB2Cost, defaultR2Rate, formatMonthlyUsd, r2StandardCost, s3Estimate } from '../src/app/calculators/storage/pricing.ts';

test('default full-month estimates and displayed amounts', () => {
  assert.equal(formatMonthlyUsd(backblazeB2Cost(1000, 500).total), '$6.88');
  assert.equal(formatMonthlyUsd(r2StandardCost('earlier', 1000, 1_000_000, 100_000).total), '$14.85');
  assert.equal(formatMonthlyUsd(r2StandardCost('updated', 1000, 1_000_000, 100_000).total), '$18.32');
  assert.equal(formatMonthlyUsd(s3Estimate(1000, 1_000_000, 100_000, 500).total), '$55.23');
});

test('B2 allowances use full average storage; only excess egress is billed', () => {
  assert.equal(backblazeB2Cost(10, 30).total, 0);
  assert.equal(backblazeB2Cost(1000, 3000).egressCost, 0);
  assert.equal(backblazeB2Cost(1000, 3001).egressCost, 0.01);
  assert.equal(formatMonthlyUsd(backblazeB2Cost(100, 50).total), '$0.63');
});

test('R2 subtracts free allowances and rounds excess usage by billing unit', () => {
  assert.equal(r2StandardCost('updated', 10, 10_000_000, 1_000_000).total, 0);
  assert.deepEqual(r2StandardCost('updated', 10.01, 10_000_001, 1_000_001), {
    storageCost: 0.0185, egressCost: 0, getCost: 0.36, putCost: 4.5, total: 4.8785,
  });
  assert.equal(r2StandardCost('earlier', 0, 11_000_001, 2_000_001).total, 9.72);
  assert.equal(formatMonthlyUsd(r2StandardCost('updated', 100, 100_000, 10_000).total), '$1.67');
});

test('the selected R2 rate can change the lowest estimate', () => {
  const b2 = backblazeB2Cost(1000, 4000).total;
  assert.ok(r2StandardCost('earlier', 1000, 1_000_000, 100_000).total < b2);
  assert.ok(r2StandardCost('updated', 1000, 1_000_000, 100_000).total > b2);
  assert.equal(defaultR2Rate(new Date('2027-01-01T00:00:00Z')), 'earlier');
  assert.equal(defaultR2Rate(new Date('2027-03-14T23:59:59Z')), 'earlier');
  assert.equal(defaultR2Rate(new Date('2027-03-15T00:00:00Z')), 'updated');
});

test('S3 applies marginal storage and egress rates at billing boundaries', () => {
  const gb = (gib) => gib * 2 ** 30 / 1e9;
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} vs ${expected}`);
  for (const [threshold, before, after] of [[51_200, 0.023, 0.022], [512_000, 0.022, 0.021]]) {
    const storage = (units) => s3Estimate(gb(units), 0, 0, 0).storageCost;
    close(storage(threshold) - storage(threshold - 1), before);
    close(storage(threshold + 1) - storage(threshold), after);
  }
  for (const [threshold, before, after] of [[100, 0, 0.09], [10_340, 0.09, 0.085], [51_300, 0.085, 0.07], [153_700, 0.07, 0.05]]) {
    const egress = (units) => s3Estimate(0, 0, 0, gb(units)).egressCost;
    close(egress(threshold) - egress(threshold - 1), before);
    close(egress(threshold + 1) - egress(threshold), after);
  }
});

test('S3 guide and large calculator example use the same decimal input convention', () => {
  assert.equal(formatMonthlyUsd(s3Estimate(10_000, 10_000_000, 1_000_000, 5_000).total), '$633.30');
  assert.equal(formatMonthlyUsd(s3Estimate(100_000, 50_000_000, 500_000, 15_000).total), '$3,352.75');
  assert.equal(formatMonthlyUsd(s3Estimate(100_000, 50_000_000, 5_000_000, 20_000).total), '$3,771.06');
});
