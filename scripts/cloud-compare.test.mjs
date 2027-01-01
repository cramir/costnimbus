import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INSTANCE_TYPES, RATES, DB_RATES, tierCost, dbCost, rankMonthly } from '../src/app/calculators/cloud-compare/pricing.ts';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, [actual, expected].join(' vs '));
}

test('Cloud Compare includes whole monthly inputs and preserves GCP precision', () => {
  assert.equal(INSTANCE_TYPES[1].gcp.name, 'e2-medium');
  assert.equal(INSTANCE_TYPES[0].gcp.hr, 0.008376428);
  assert.equal(INSTANCE_TYPES[6].gcp.hr, 0.262028);
  for (const [id, expected] of Object.entries({ aws: 866.06, azure: 853.86, gcp: 886.7167 })) {
    const { storage, egress } = RATES[id];
    near(INSTANCE_TYPES[2][id].hr * 730 * 5 + tierCost(5000, storage) +
      tierCost(500, egress) + dbCost(id, 2, 730, 500), expected);
  }
});

test('storage tiers are marginal, including the first unit above 50 TiB', () => {
  near(tierCost(51201, RATES.aws.storage), 51200 * 0.023 + 0.022);
  near(tierCost(200000, RATES.azure.storage), 51200 * 0.0208 + 148800 * 0.019968);
  near(tierCost(512001, RATES.aws.storage), 51200 * 0.023 + 460800 * 0.022 + 0.021);
  near(tierCost(200000, RATES.gcp.storage), 4000);
});

test('egress allowances and thresholds use provider units', () => {
  for (const { egress } of [RATES.aws, RATES.azure]) assert.equal(tierCost(100, egress), 0);
  near(tierCost(10341, RATES.aws.egress), 10240 * 0.09 + 0.085);
  near(tierCost(50101, RATES.azure.egress), 10000 * 0.087 + 40000 * 0.083 + 0.07);
  assert.equal(tierCost(1, RATES.gcp.egress), 0);
  near(tierCost(10241, RATES.gcp.egress), 1023 * 0.12 + 9216 * 0.11 + 0.08);
});

test('single-zone MySQL bills storage for every instance and the entire month', () => {
  near(dbCost('aws', 2, 1, 500), 2 * (0.171 + 500 * 0.115));
  near(dbCost('azure', 2, 730, 500), 2 * (2 * 0.0855 * 730 + 500 * 0.115));
  near(dbCost('gcp', 2, 730, 500), 2 * ((2 * 0.0413 + 8 * 0.007) * 730 + 500 * 0.17));
  near(dbCost('gcp', 2, 0, 500), 170);
});

test('Azure advertises the Dadsv5 family supporting Standard_D2ads_v5 at the modeled two-core rate', () => {
  assert.match(DB_RATES.azure.service, /\bDadsv5\b/);
  near(DB_RATES.azure.computeHr, 0.171);
});

test('joint winners share the lowest displayed monthly amount, including sub-cent differences', () => {
  // Standard VMs at 700 hours, 50,000 units of storage, 528 per DB and 507 transferred.
  const exact = rankMonthly({ aws: 1893.73, azure: 1782.509, gcp: 1782.509 });
  assert.deepEqual(exact.winners, ['azure', 'gcp']);
  assert.equal(exact.minTotal, 1782.51);
  // Defaults with 201 per DB and 501 transferred.
  const close = rankMonthly({ aws: 797.38, azure: 785.177, gcp: 785.1767 });
  assert.deepEqual(close.winners, ['azure', 'gcp']);
  assert.equal(close.minTotal, 785.18);
  assert.equal(close.savings, 12.20);
  assert.deepEqual(rankMonthly({ aws: 866.06, azure: 853.86, gcp: 886.7167 }).winners, ['azure']);
});
