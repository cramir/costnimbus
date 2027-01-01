import assert from 'node:assert/strict';
import test from 'node:test';
import {calculate, DEFAULTS, cents} from '../src/app/calculators/serverless/pricing.ts';

const model = patch => calculate({...DEFAULTS,...patch});
const row = (id,patch) => model(patch).providers.find(p => p.id === id);
const close = (actual,expected) => assert.ok(Math.abs(actual-expected) < 1e-8, actual + ' vs ' + expected);

test('default excludes incompatible isolates even if the smaller configuration looks cheaper', () => {
  const {providers, winners, highest} = model();
  assert.deepEqual(winners.map(p => p.id), ['azure']);
  assert.deepEqual(providers.filter(p => !p.excluded).map(p => cents(p.total)), [10340,10730,11606,39273]);
  close(highest, 392.73);
  assert.equal(row('workers').excluded,true);
  assert.equal(model({arch:'arm'}).winners[0].id,'lambda');
});

test('all zero estimates share the lowest price, even after changing architecture', () => {
  const options = {requests:1e6, memoryMB:128, durationMs:1, activeMs:1, arch:'arm'};
  const {lowest,winners,providers,x86,arm} = model(options);
  assert.equal(lowest,0);
  assert.deepEqual(winners.map(p => p.id).sort(),['azure','gcp','lambda']);
  assert.equal(x86.total,arm.total);
  assert.ok(providers.every(p => Number.isFinite(p.total)));
  assert.ok(model({...options,includeFree:false}).lowest > 0);
});

test('Lambda x86 and arm64 apply progressive rates to the same GB-seconds at high volume', () => {
  const {x86,arm}=model({requests:2e9,memoryMB:4096,durationMs:3000,includeFree:false});
  // 24 billion GB-seconds plus 2,000 million requests.
  close(x86.total,400 + 6e9*0.0000166667 + 9e9*0.000015 + 9e9*0.0000133334);
  close(arm.total,400 + 7.5e9*0.0000133334 + 11.25e9*0.0000120001 + 5.25e9*0.0000106667);
});

test('Azure Consumption rounds memory independently of duration and excludes above 1.5 GB', () => {
  const options={requests:1e6,memoryMB:129,durationMs:10,includeFree:false};
  close(row('azure',options).total,0.20 + 0.25*100000*0.000016);
  close(row('azure',{...options,durationMs:101}).total,0.20 + 0.25*101000*0.000016);
  assert.equal(row('azure',{memoryMB:1536}).excluded,false);
  assert.equal(row('azure',{memoryMB:1537}).excluded,true);
});

test('Cloud Run bills full vCPU time and rounded instance blocks with a 512 MiB floor', () => {
  const options={durationMs:101,memoryMB:128,requests:2e6,vCPU:2};
  close(row('gcp',options).total,(800000-180000)*0.000024);
  close(row('gcp',{...options,includeFree:false}).total,0.8 + 800000*0.000024 + 200000*0.0000025);
  close(row('gcp',{...options,durationMs:100,vCPU:1}).total,20000*0.000024);
});

test('Workers Paid bills monthly CPU overage independently of request count and duration', () => {
  const options={memoryMB:128,requests:10e6,activeMs:3};
  assert.equal(row('workers',options).excluded,false);
  close(row('workers',options).total,5);
  close(row('workers',{...options,activeMs:4,includeFree:false}).total,5.2);
  close(row('workers',{...options,requests:20e6,durationMs:9000}).total,8.6);
  assert.equal(row('workers',{memoryMB:129}).excluded,true);
});

test('Vercel Pro counts every invocation and applies fee and available usage credit once', () => {
  const options={requests:36e6,durationMs:1000,activeMs:100,memoryMB:2048};
  close(row('vercel',{requests:100000}).total,20);
  close(row('vercel',options).total,36*0.6+1000*0.128+20000*0.0106);
  close(row('vercel',{...options,memoryMB:2049,includeFree:false}).total,36*0.6+1000*0.128+40000*0.0106);
});
