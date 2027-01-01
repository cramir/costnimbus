import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import ts from 'typescript';
import { checkFeed, fetchLive, rateMatches } from './siem-live.mjs';

const scripts = path.dirname(fileURLToPath(import.meta.url));
const manifest = { site: 'https://example.invalid', page: '/siem/' };
const js = '/_next/static/immutable/chunks/rate.js';
const tag = src => `<script src="${src}"></script>`;
const response = (text, type, status = 200) => new Response(text, { status, headers: { 'content-type': type } });

const marker = {label:'sample', platform:'sentinel', field:'pricePerGB', value:'4.30'};
const samplePlatform = price => `const platforms = [{id:'sentinel',model:'per-gb',pricePerGB:${price}}];`;

test('rates must be unique literals on the named platform, including minified decimal amounts', () => {
  function matches(price, value = '4.30') {
    return rateMatches([{...marker, value}], [samplePlatform(price)])[0];
  }
  for (const v of ['.1', '0.1', '0.10']) assert.ok(matches(v, '0.10'));
  for (const v of ['4.3','4.30']) assert.ok(matches(v));
  for (const v of ['14.3', '14.30', '34.30', '3.4.30', '4.31', '4.301', '4.3e5', '-4.3', '"4.30"', '4.30+1', '4.3,pricePerGB:7', '4.3,...rates']) {
    assert.ok(!matches(v), v);
  }
  for (const v of ['10.1', '1.1', '.11']) assert.ok(!matches(v, '0.10'));
  assert.deepEqual(rateMatches([marker], [samplePlatform(4.3), samplePlatform(4.4)]), [false]);
  assert.deepEqual(rateMatches([marker], ["/* " + samplePlatform(4.3) + " */"]), [false]);
});

test('each SIEM rate change is detected even with the old rate in comments or another platform', () => {
  const {markers, repoFile} = JSON.parse(fs.readFileSync(path.join(scripts, 'rate-manifest.json')));
  const source = fs.readFileSync(path.join(scripts, '..', repoFile), 'utf8');
  const check = text => rateMatches(markers, [text], ts.ScriptKind.TSX);
  assert.equal(markers.length, 16);
  assert.deepEqual(check(source), markers.map(() => true));
  for (const [i,m] of markers.entries()) {
    const field = m.field + ': ' + m.value;
    const changed = source.replace(field, m.field + ': 876.54 /* ' + field + ' */');
    assert.notEqual(changed, source);
    assert.deepEqual(check(changed), markers.map((_, n) => n !== i));
  }
});

test('both Next layouts and deduplication with query strings', async t => {
  const html = tag(js) + tag(manifest.site + js + '#id') + tag('/_next/static/chunks/a.js?v=1');
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    calls.push(url);
    return calls.length === 1 ? response(html, 'text/html') : response('rate=4.3', 'text/javascript');
  });
  const r = await fetchLive(manifest);
  assert.equal(r.chunkCount, 2);
  assert.deepEqual([r.loaded, r.failed, r.verified], [2, 0, true]);
  assert.deepEqual(calls, ['/siem/', js, '/_next/static/chunks/a.js?v=1'].map(p => manifest.site + p));
});

test('limits concurrent bundle requests and respects the overall deadline', async t => {
  const page = Array.from({ length: 8 }, (_, i) => tag(js + '?' + i)).join('');
  let active = 0;
  let peak = 0;
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    signal.throwIfAborted();
    if (url.endsWith('/')) return response(page, 'text/html');
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return response('rate=4.3', 'text/javascript');
  });
  const complete = await fetchLive(manifest);
  assert.equal(peak, 5);
  assert.equal(complete.loaded, 8);
  const cancelled = await fetchLive(manifest, AbortSignal.abort());
  assert.equal(cancelled.verified, false);
  assert.equal(cancelled.body, '');
});

for (const layout of ['chunks', 'immutable/chunks']) {
  test(layout + ' counts distinct failed assets and withholds partial results', async t => {
    const base = '/_next/static/' + layout + '/';
    const page = ['a', 'a', 'b', 'c'].map(id => tag(base + id + '.js')).join('');
    t.mock.method(globalThis, 'fetch', async url => {
      if (url.endsWith('/')) return response(page, 'text/html');
      if (url.endsWith('a.js')) return response('x:4.3', 'application/javascript');
      return response('error:4.3', 'text/html', url.endsWith('b.js') ? 404 : 200);
    });
    const r = await fetchLive(manifest);
    assert.deepEqual([r.chunkCount, r.loaded, r.failed, r.verified], [3, 1, 2, false]);
    assert.ok(r.error);
    assert.equal(r.body, '');
  });
}

test('missing, partial, failed or non-JS responses cannot verify', async t => {
  const many = Array.from({length:26}, (_, i) => tag(js + '?' + i)).join('');
  const page = tag(js) + tag(js + '?next');
  const cases = [
    [response(page, 'text/html', 500)],
    [response('<title>404 Not Found</title>' + page, 'text/html')],
    ...['<html>4.3</html>', many, tag('https://other.invalid' + js)].map(s => [response(s, 'text/html')]),
    ...[response('4.3', 'text/javascript', 403), response('4.3', 'text/html'),
      response('<html>4.3</html>', 'text/javascript'), response('', 'text/javascript'), null]
      .map(r => [response(page, 'text/html'), response('rate=4.3', 'application/javascript'), r]),
  ];
  let queue;
  t.mock.method(globalThis, 'fetch', async () => {
    const r = queue.shift();
    if (!r) throw Error('fetch failed');
    return r;
  });
  for (queue of cases) {
    const r = await fetchLive(manifest);
    assert.ok(r.error);
    assert.equal(r.verified, false);
    assert.equal(r.body, '');
    assert.equal(queue.length, 0);
  }
});

test('--record writes only when both repository and live checks pass', t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'siem-test-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const dir = path.join(root, 'scripts');
  fs.mkdirSync(dir);
  fs.symlinkSync(path.resolve(scripts, '../node_modules'), path.join(root, 'node_modules'), 'dir');
  for (const file of ['check-rate-drift.mjs','siem-live.mjs']) fs.copyFileSync(path.join(scripts, file), path.join(dir, file));
  const dataset = path.join(root, 'index.json');
  fs.writeFileSync(path.join(dir, 'rate-manifest.json'), JSON.stringify({
    ...manifest, repoFile: 'rates', markers: [marker],
  }));
  for (const [repo, status, rate, expected] of [
    ['4.3', 503, '4.3', 1], ['4.31', 200, '4.3', 1],
    ['4.3', 200, '4.31', 1], ['4.3', 200, '4.3', 0],
  ]) {
    fs.writeFileSync(path.join(root, 'rates'), samplePlatform(repo));
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
      process.argv.push('--record');
      globalThis.fetch = async url => url.endsWith('.js')
        ? new Response(${JSON.stringify(samplePlatform(rate))}, {status:${status},headers:{'content-type':'text/javascript'}})
        : new Response('${tag(js)}', {headers:{'content-type':'text/html'}});
      await import('./scripts/check-rate-drift.mjs');
    `], {cwd:root, env:{...process.env,PRICE_INDEX_DATASET:dataset},encoding:'utf8'});
    assert.equal(result.status, expected, result.stderr);
    assert.equal(fs.existsSync(dataset), expected===0);
    const {live, recorded} = JSON.parse(result.stdout);
    assert.equal(Boolean(recorded), expected===0);
    assert.equal(live.verified, status === 200);
    assert.equal(live.ratesMatch, status === 200 ? rate === '4.3' : null);
    assert.equal(live.chunks, 1);
    assert.deepEqual([live.loaded, live.failed], status === 200 ? [1, 0] : [0, 1]);
    assert.deepEqual(live.missing, status !== 200 ? null : rate === '4.3' ? [] : ['sample (4.30)']);
  }
});

test('RSS needs a successful XML response containing an item', async t => {
  const item = '<rss><channel><item>example</item></channel></rss>';
  const xml = 'application/rss+xml; charset=utf-8';
  const sample = [
    response(item, xml),
    response('<rss><channel></channel></rss>', xml),
    response('<html>unavailable</html>', 'text/html'),
    response(item, xml, 503),
  ];
  t.mock.method(globalThis, 'fetch', async () => sample.shift());
  assert.equal(await checkFeed(manifest), true);
  assert.equal(await checkFeed(manifest), false);
  await assert.rejects(checkFeed(manifest), /content type/);
  await assert.rejects(checkFeed(manifest), /503/);
});
