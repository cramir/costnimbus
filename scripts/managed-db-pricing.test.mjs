import assert from 'node:assert/strict';
import test from 'node:test';
import { calculate, DEFAULTS, ranges, RATES, sizes, quoteUSD, update } from '../src/app/calculators/managed-db/pricing.ts';

const model = patch => calculate({ ...DEFAULTS, ...patch });
const close = (value, target) => assert.ok(Math.abs(value - target) < 1e-8, value + ' vs ' + target);

test('all range defaults and both endpoints are selectable', () => {
  for (const [key, { min, max, step }] of Object.entries(ranges)) {
    assert.ok(DEFAULTS[key] >= min && DEFAULTS[key] <= max);
    assert.equal((max - min) % step, 0);
    assert.equal((DEFAULTS[key] - min) % step, 0);
  }
  assert.equal(DEFAULTS.io, 100);
  assert.equal(ranges.io.max, 2000);
  assert.equal(ranges.storage.min, 20);
});

test('default costs reconcile every line and keep missing quotes unpriced', () => {
  const { rds, provisioned, serverless, neon, cluster, vitess } = model();
  close(rds.total, 183.42);
  close(provisioned.total, 149.72);
  close(serverless.total, 380.4);
  close(neon.total, 359.12);
  assert.equal(cluster, 99);
  assert.equal(vitess, null);
  for (const row of [rds, provisioned, serverless, neon, model({ storageQuote: '32' }).vitess]) {
    close(row.total, row.compute + row.replicas + row.storage + row.io);
  }
});

test('Multi-AZ uses the actual engine rate and standby volume plus a full Single-AZ reader', () => {
  const pg = model({ engine: 'PostgreSQL', hours: 100 });
  close(pg.rds.compute, 14.5);
  close(pg.rds.replicas, 7.2);
  close(pg.rds.storage, 34.5);
  const single = model({ engine: 'PostgreSQL', hours: 100, ha: false, replicas: 0 });
  close(single.rds.total, 7.2 + 11.5);
  const mysql = model({ instance: 'db.r6g.xlarge', hours: 100, replicas: 2 });
  close(mysql.rds.total, 85.9 + 86 + 46);
  close(mysql.provisioned.compute, 51.9);
});

test('only Aurora Standard bills I/O requests, once per cluster', () => {
  const empty = model({ io: 0, replicas: 4 });
  const full = model({ io: 2000, replicas: 4 });
  for (const name of ['provisioned', 'serverless']) {
    close(full[name].total - empty[name].total, 400);
    close(full[name].storage, 10);
  }
  assert.deepEqual(full.rds, empty.rds);
  assert.equal(full.rds.io, 0);
  assert.deepEqual(full.neon, empty.neon);
});

test('one Aurora reader can provide HA without paying twice, including Serverless v2', () => {
  for (const key of ['provisioned', 'serverless']) {
    const writer = model({ replicas: 0, ha: false })[key];
    const failover = model({ replicas: 0, ha: true })[key];
    assert.deepEqual(failover, model({ replicas: 1 })[key]);
    close(failover.total - writer.total, writer.compute);
    close(model({ replicas: 3 })[key].replicas, 3 * writer.compute);
  }
  close(model({ acu: 3, hours: 10, replicas: 2 }).serverless.total, 3 * .12 * 10 * 3 + 30);
});

test('all seven classes support separate RDS engines, with Aurora provisioned only on supported versions', () => {
  for (const engine of ['MySQL', 'PostgreSQL']) {
    for (const instance of Object.keys(sizes)) {
      const row = model({ engine, instance });
      assert.ok(row.rds.total > 0);
      assert.equal(row.provisioned === null, ['db.t3.micro', 'db.t3.small'].includes(instance));
      assert.deepEqual(row.serverless, model().serverless);
      assert.deepEqual(row.neon, model().neon);
    }
  }
});

test('Neon Scale uses explicit CU-hours across all computes and one shared storage charge', () => {
  const { neon } = model({ cu: 0.25, hours: 10, replicas: 5 });
  close(neon.total, .25 * .222 * 10 * 6 + 100 * .35);
  close(model({ hours: 1, replicas: 0 }).neon.total, .222 + 35);
});

test('Vitess prices full-month clusters independently and requires a matching storage quote', () => {
  for (const cluster of Object.keys(RATES.vitess)) {
    const quoted = model({ storageQuote: '4.25', cluster, replicas: 5, hours: 1 });
    close(quoted.vitess.total, RATES.vitess[cluster].monthly + 4.25);
  }
  for (const bad of ['', ' ', '-1', '1e4', 'NaN', '1.999', '1,000', '1234567890']) assert.equal(quoteUSD(bad), null);
  const entry = update(DEFAULTS, { storageQuote: '0' });
  assert.equal(calculate(entry).vitess.total, 99);
  assert.equal(update(entry, { storage: 200 }).storageQuote, '');
  assert.equal(update(entry, { cluster: 'PS-80' }).storageQuote, '');
  assert.equal(update(entry, { replicas: 0 }).storageQuote, '0');
});
