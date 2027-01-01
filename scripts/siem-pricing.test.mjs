import assert from 'node:assert/strict';
import test from 'node:test';
import { calculate, DEFAULTS, snapshots } from '../src/app/calculators/siem/pricing.ts';

const model = changes => calculate({ ...DEFAULTS, ...changes });
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} vs ${expected}`);

test('self-managed Basic uses EC2, replicated gp3 and single-copy snapshots without a paid subscription', () => {
  for (const [gb, nodes, monthly, splunk] of [[50,5,6312,16331],[100,6,6946,20758]]) {
    const { costs, hot, cold, nodes: count } = model({gb});
    assert.equal(count, nodes);
    assert.equal(costs.elastic.license, 0);
    close(costs.elastic.compute, nodes * .4032 * 730);
    close(hot, gb * 30 * 2 * 1.1 * .08);
    close(cold, gb * 60 * 1.1 * .023);
    assert.equal(Math.round(costs.elastic.total), monthly);
    assert.equal(Math.round(costs.splunk.total), splunk);
    assert.deepEqual(model({gb, hosts: 5000, managedHours:0}).costs.elastic, costs.elastic);
  }
  assert.equal(model({gb:75}).nodes, 5);
  assert.equal(model({gb:76}).nodes, 6);
  assert.equal(model({days:30}).cold,0);
  close(snapshots(51201), 51200*.023 + .022);
  close(snapshots(512001), 51200*.023 + 460800*.022 + .021);
});

test('Sentinel never auto-switches and the commitment has a floor and discounted overage', () => {
  for (const gb of [1,50,99,100,101,500,1000]) {
    const {sentinelOptions, costs} = model({gb});
    close(costs.sentinel.license, gb * 30 * 4.3);
    close(sentinelOptions.commitment.license, Math.max(100, gb) * 30 * 2.96);
    assert.equal(model({gb, sentinelMode:'commitment'}).costs.sentinel.total, sentinelOptions.commitment.total);
  }
  const { payg, commitment } = model({gb:100}).sentinelOptions;
  assert.equal(payg.total,15900);
  assert.equal(commitment.total,11880);
  close(model({gb:100,days:365}).sentinelOptions.commitment.storage,2750);
});

test('Serverless charges ingest and steady-state storage at the selected floors plus managed labor', () => {
  for (const [elasticMode, ingest, retention] of [['essentials',.09,.017],['complete',.11,.019]]) {
    const cost = model({elasticMode, managedHours: 0, hosts: 5000}).costs.elastic;
    close(cost.license,1500*ingest);
    close(cost.storage,4500*retention);
    close(cost.total,1500*ingest + 4500*retention);
    close(model({elasticMode}).costs.elastic.total, cost.total+3000);
  }
});

test('unpriced Elastic quotes are excluded from ranking, and quotes never add EC2 or storage twice', () => {
  for (const elasticMode of ['hosted','perHost']) {
    for (const value of [null, 0, -1, NaN, Infinity, 1e12]) {
      const {costs,winners} = model({elasticMode, hostedQuote:value, hostRate:value});
      assert.equal(costs.elastic, null);
      assert.ok(!winners.includes('elastic'));
    }
  }
  const hosted = model({elasticMode:'hosted', hostedQuote:1550, managedHours:10}).costs.elastic;
  assert.equal(hosted.total,3050);
  assert.equal(hosted.storage + hosted.compute,0);
  assert.equal(model({elasticMode:'perHost',hostRate:1.25,hosts:5000,managedHours:0}).costs.elastic.total,6250);
});

test('all priced scenarios and displayed shares remain finite across supported inputs', () => {
  for (const gb of [1,49,50,99,100,199,200,1000]) for (const days of [30,90,365,730]) {
    const { costs, elasticOptions, sentinelOptions } = model({gb,days,hosts:5000,hostRate:30,hostedQuote:999});
    for (const row of Object.values({...costs,...elasticOptions,...sentinelOptions})) {
      assert.ok(Number.isFinite(row.total) && row.total>0);
      close(row.total,row.license+row.compute+row.storage+row.labor);
    }
  }
});
