import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateEbsCosts } from '../src/app/calculators/ebs-storage/pricing.ts';

const row = (r, key) => r.costs.find(v => v.key === key);
const model = (size = 500, iops = 3000, throughput = 125, volumes = 1, hours = 730) =>
  estimateEbsCosts(size, iops, throughput, volumes, hours);
const cents = n => Math.round(n * 100);

test('retained baseline gp3 costs $40 and only validated matches can win', () => {
  const r = model();
  assert.equal(r.cheapest.key, 'gp3');
  assert.equal(cents(row(r, 'gp3').total), 4000);
  assert.equal(row(r, 'gp2').match, 'does-not-meet');
  assert.equal(row(r, 'sc1').match, 'unverified');
  assert.equal(row(r, 'azure-premium-v2').match, 'unverified');
  assert.equal(r.gp3VsGp2Savings, 0);
});

test('1,000 MiB/s charges for at least 4,000 IOPS', () => {
  const r = row(model(500, 3000, 1000), 'gp3');
  assert.equal(r.match, 'eligible');
  assert.equal(r.effectiveIops, 4000);
  assert.equal(r.effectiveThroughput, 1000);
  assert.equal(cents(r.total), 8000);
});

test('gp3 size constraint and unsupported requests never show clipped prices', () => {
  const tooSmall = model(100, 64000);
  assert.equal(row(tooSmall, 'gp3').match, 'does-not-meet');
  assert.equal(row(tooSmall, 'gp3').total, null);
  assert.equal(tooSmall.cheapest, undefined);
  assert.equal(row(model(500, 64000), 'gp3').match, 'eligible');
  assert.equal(row(model(100, 50000), 'gp3').match, 'eligible');
  assert.equal(row(model(160, 80000, 2000), 'gp3').match, 'eligible');
  assert.equal(row(model(160, 80001, 2000), 'gp3').match, 'does-not-meet');
});

test('monthly proration is provisioned time, not instance runtime', () => {
  const full = row(model(), 'gp3');
  const released = row(model(500, 3000, 125, 1, 160), 'gp3');
  assert.equal(cents(full.total), 4000);
  assert.equal(cents(released.total), 877);
  assert.equal(cents(row(model(500, 3000, 1000, 5), 'gp3').total), 40000);
});

test('gp2 sustained throughput and IOPS exclude burst credits', () => {
  assert.equal(row(model(170, 500, 128), 'gp2').match, 'eligible');
  assert.equal(row(model(170, 500, 129), 'gp2').match, 'does-not-meet');
  assert.equal(row(model(200, 600, 250), 'gp2').match, 'does-not-meet');
  assert.equal(row(model(334, 1000, 250), 'gp2').match, 'eligible');
  assert.equal(row(model(500, 3000), 'gp2').match, 'does-not-meet');
  assert.equal(row(model(1000, 3000), 'gp2').match, 'eligible');
});

test('no winner when validated rows miss the throughput target', () => {
  const r = model(10, 3000, 2000);
  assert.equal(r.cheapest, undefined);
  assert.equal(row(r, 'gp3').total, null);
});

test('comparison savings only when both gp2 and gp3 meet the targets', () => {
  const r = model(1000);
  assert.equal(Math.round(r.gp3VsGp2Savings), 20);
  assert.equal(cents(r.gp3VsGp2AnnualSavings), 24000);
});
