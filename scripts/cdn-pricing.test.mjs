import assert from 'node:assert/strict';
import test from 'node:test';
import {calculate, cents, DEFAULTS, PRESETS} from '../src/app/calculators/cdn/pricing.ts';

const model = patch => calculate({...DEFAULTS,...patch});
const row = (id,patch) => model(patch).providers.find(p => p.id === id);
const close = (actual,expected) => assert.ok(Math.abs(actual-expected) < 1e-8, actual + ' vs ' + expected);

test('default results exclude missing quotes and unconfirmed plans', () => {
  assert.deepEqual(model().winners.map(p => p.id),['bunny']);
  assert.deepEqual(model().providers.filter(p => p.monthly!==null).map(p => cents(p.monthly)),[10000,40000,169250,175296]);
  assert.equal(row('fastly').monthly,null);
  assert.equal(row('cloudflare').monthly,null);
  assert.equal(model().breakEvenGB,null);
  for (const preset of PRESETS) {
    const {lowest,highest,providers}=model(preset);
    assert.ok(Number.isFinite(lowest) && Number.isFinite(highest));
    assert.ok(providers.every(p => p.monthly===null || p.monthly>=0));
  }
});

test('CloudFront account grant, regional HTTPS prices and GB tier boundaries', () => {
  const usage={gb:1024,requests:10e6};
  close(row('cloudfront',usage).monthly,0);
  close(row('cloudfront',{...usage,cloudFrontFree:false}).monthly,1024*0.085+10);
  close(row('cloudfront',{...usage,requests:20e6,region:'EU'}).monthly,12);
  close(row('cloudfront',{gb:1024+51201}).bandwidth,10240*0.085+40960*0.08+0.06);
  close(row('cloudfront',{gb:512001,cloudFrontFree:false}).bandwidth,
    10240*0.085+40960*0.08+102400*0.06+358400*0.04+0.03);
});

test('Front Door Standard bills the base fee plus marginal bands in GB and 10k request units', () => {
  const {fee,bandwidth,request}=row('frontDoor',{gb:150001,requests:5_000_010_000,region:'EU'});
  close(fee,35);
  close(bandwidth,10000*0.0825+40000*0.065002+100000*0.056001+0.014083);
  close(request,25000*0.009+75000*0.0081+400000*0.00729+0.006561);
});

test('Cloudflare Pro comparison uses the confirmed billing cycle and request-dependent crossover', () => {
  const options={proEligible:true,requests:1e6};
  close(row('cloudflare',options).monthly,25);
  close(row('cloudflare',{...options,proBilling:'annual'}).monthly,20);
  assert.equal(model(options).breakEvenGB,1024+295);
  assert.equal(model({...options,requests:1e9}).breakEvenGB,1);
  assert.equal(model({proEligible:true}).winners[0].id,'cloudflare');
});

test('Fastly public tiers cover only the stated range and a quote applies only outside it', () => {
  const options={gb:20000,requests:200e6,fastlyQuote:1};
  close(row('fastly',options).monthly,9900*0.12+10000*0.08+9900*0.01+10000*0.0095);
  assert.deepEqual(model(PRESETS[0]).winners.map(p => p.id).sort(),['cloudfront','fastly']);
  for (const changes of [{gb:20001},{requests:200e6+1}]) {
    const above={...options,...changes};
    assert.equal(model(above).winners[0].id,'fastly');
    for (const fastlyQuote of [null,NaN,Infinity,-1,0,0.001,1.234,1e10]) {
      assert.equal(row('fastly',{...above,fastlyQuote}).monthly,null);
    }
  }
});

test('Bunny and KeyCDN apply a minimum only to the shortfall and charge no request fee', () => {
  for (const requests of [1e6,1e11]) {
    close(row('bunny',{gb:1,requests}).monthly,1);
    close(row('keycdn',{gb:1,requests}).monthly,4);
    close(row('bunny',{gb:100001,requests}).monthly,1000.01);
    close(row('keycdn',{gb:100001,requests}).monthly,400+1200+1000+0.01);
  }
});
