import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { checkFeed, fetchLive, hasRate } from './siem-live.mjs';

const scripts = path.dirname(fileURLToPath(import.meta.url));
const manifest = { site: 'https://example.invalid', page: '/siem/' };
const js = '/_next/static/immutable/chunks/rate.js';
const tag = src => `<script src="${src}"></script>`;
const response = (text, type, status = 200) => new Response(text, { status, headers: { 'content-type': type } });

test('matches full decimal rates including minified literals', () => {
  for (const v of ['.1', '0.1', '0.10']) assert.ok(hasRate('rate:' + v, '0.10'));
  assert.ok(hasRate('rate:4.3,', '4.30'));
  for (const v of ['14.30', '4.31', '4.301', '4.3e5', '-4.3']) assert.ok(!hasRate(v, '4.30'));
  for (const v of ['10.1', '1.1', '.11']) assert.ok(!hasRate(v, '0.10'));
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
  assert.deepEqual(calls, ['/siem/', js, '/_next/static/chunks/a.js?v=1'].map(p => manifest.site + p));
});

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
    assert.equal(r.body, '');
    assert.equal(queue.length, 0);
  }
});

test('--record writes only when both repository and live checks pass', t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'siem-test-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const dir = path.join(root, 'scripts');
  fs.mkdirSync(dir);
  for (const file of ['check-rate-drift.mjs','siem-live.mjs']) fs.copyFileSync(path.join(scripts, file), path.join(dir, file));
  const dataset = path.join(root, 'index.json');
  fs.writeFileSync(path.join(dir, 'rate-manifest.json'), JSON.stringify({
    ...manifest, repoFile: 'rates', markers: [{label: 'sample', value: '4.30'}],
  }));
  for (const [repo, status, expected] of [['4.3', 503, 1], ['4.31', 200, 1], ['4.3', 200, 0]]) {
    fs.writeFileSync(path.join(root, 'rates'), repo);
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
      process.argv.push('--record');
      globalThis.fetch = async url => url.endsWith('.js')
        ? new Response('rate=4.3', {status:${status},headers:{'content-type':'text/javascript'}})
        : new Response('${tag(js)}', {headers:{'content-type':'text/html'}});
      await import('./scripts/check-rate-drift.mjs');
    `], {cwd:root, env:{...process.env,PRICE_INDEX_DATASET:dataset},encoding:'utf8'});
    assert.equal(result.status, expected, result.stderr);
    assert.equal(fs.existsSync(dataset), expected===0);
    assert.equal(Boolean(JSON.parse(result.stdout).recorded), expected===0);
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
