import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backblazeB2Cost, defaultR2Rate, formatMonthlyUsd, r2StandardCost, s3Estimate } from '../src/app/calculators/storage/pricing.ts';

test('default full-month estimates and displayed amounts', () => {
  assert.equal(formatMonthlyUsd(backblazeB2Cost(1000, 500).total), '$6.88');
  assert.equal(formatMonthlyUsd(r2StandardCost('earlier', 1000, 1_000_000, 100_000).total), '$14.85');
  assert.equal(formatMonthlyUsd(r2StandardCost('updated', 1000, 1_000_000, 100_000).total), '$18.32');
  assert.equal(formatMonthlyUsd(s3Estimate(1000, 1_000_000, 100_000, 500).total), '$59.90');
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
