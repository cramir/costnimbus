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
  const small = model(100, 100, 125);
  assert.equal(row(small, 'gp2').effectiveThroughput, 75);
  assert.equal(row(small, 'gp2').match, 'does-not-meet');
  assert.equal(small.gp3VsGp2Savings, 0);
  assert.equal(row(model(170, 500, 127), 'gp2').match, 'eligible');
  assert.equal(row(model(170, 500, 128), 'gp2').match, 'does-not-meet');
  assert.equal(row(model(171, 500, 128), 'gp2').match, 'eligible');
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

test('Google Persistent Disk includes I/O and AWS io2 applies the second tier per volume', () => {
  assert.equal(cents(row(model(500, 10000), 'gcp-pd-ssd').total), 8500);
  assert.equal(cents(row(model(500, 64000, 125, 2), 'io2').total), 719700);
});

test('Premium SSD v2 prices East US capacity and valid performance in decimal MB/s', () => {
  const base = row(model(1000, 3000, 100), 'azure-premium-v2');
  assert.equal(cents(base.total), 8030);
  const boosted = row(model(1000, 3000, 900), 'azure-premium-v2');
  assert.equal(boosted.effectiveThroughput, 944);
  assert.equal(boosted.effectiveIops, 3776);
  assert.equal(cents(boosted.total), 11715);
  assert.equal(row(model(10, 6000), 'azure-premium-v2').total, null);
});

test('Standard SSD rounds capacity up, limits transactions per disk per hour and prorates time', () => {
  const disk = (size, tx = 0, hours = 730, count = 1) =>
    row(estimateEbsCosts(size, 3000, 125, count, hours, tx), 'azure-standard-ssd');
  assert.equal(cents(disk(128).total), 960);
  assert.equal(cents(disk(129).total), 1920);
  assert.equal(cents(disk(500).total), 3840);
  assert.equal(cents(disk(128, 10000, 365, 2).total), 1106);
  assert.equal(cents(disk(128, 500000).total), 5258);
  assert.equal(disk(128, 500000).total, disk(128, 294400).total);
  assert.equal(disk(32768).total, null);
});

test('illustrative rows with unsupported capacity or provisioned IOPS withhold pricing', () => {
  for (const [key, min, max, iops] of [
    ['st1', 125, 16384, 100], ['sc1', 125, 16384, 100],
    ['io1', 4, 16384, 200], ['io2', 4, 65536, 4000],
    ['gcp-pd-balanced', 10, 65536, 100], ['gcp-pd-ssd', 10, 65536, 100],
  ]) {
    assert.equal(row(model(min - 1, iops), key).total, null);
    assert.ok(row(model(min, iops), key).total > 0);
    assert.equal(row(model(max + 1, iops), key).total, null);
    assert.ok(row(model(max, iops), key).total > 0);
  }
  assert.equal(row(model(100, 5001), 'io1').total, null);
  assert.equal(row(model(50, 50001), 'io2').total, null);
  assert.equal(row(model(500, 64001), 'io2').total, null);
});
