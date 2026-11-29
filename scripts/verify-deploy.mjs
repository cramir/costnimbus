#!/usr/bin/env node
// Post-push deploy verification (pipeline improvement P2, approved 2026-11-29).
// Run after every costnimbus master push. Reads scripts/rate-manifest.json,
// polls the live site until every marker value is served in the page JS chunks
// and the RSS feed answers with items. Deploy typically lands within a minute.
// Usage: node scripts/verify-deploy.mjs [--wait seconds] (default 300)
// Exit 0 = verified live, 1 = not verified within the wait window.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'rate-manifest.json'), 'utf8'));

function waitMs() {
  const i = process.argv.indexOf('--wait');
  if (i !== -1 && process.argv[i + 1]) return Number(process.argv[i + 1]) * 1000;
  return 300000;
}
const DEADLINE = Date.now() + waitMs();

function numForms(value) {
  const forms = new Set([value]);
  const n = Number(value);
  if (!Number.isNaN(n)) forms.add(String(n));
  return [...forms];
}

async function attempt() {
  const result = { markers: {}, feed: null };
  let html = '';
  try {
    const res = await fetch(MANIFEST.site + MANIFEST.page);
    result.pageStatus = res.status;
    html = await res.text();
  } catch (e) {
    result.pageError = String(e);
    return result;
  }
  const chunks = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"'\s>]+\.js/g)].map((x) => x[0]))].slice(0, 25);
  let bodies = '';
  for (const c of chunks) {
    try {
      const r = await fetch(MANIFEST.site + c);
      bodies += await r.text();
    } catch (e) {}
  }
  result.chunkCount = chunks.length;
  for (const m of MANIFEST.markers) {
    result.markers[m.label] = numForms(m.value).some((v) => bodies.includes(v));
  }
  try {
    const f = await fetch(MANIFEST.site + (MANIFEST.feed || '/feed.xml'));
    const text = await f.text();
    result.feed = f.status === 200 && text.includes('<item');
  } catch (e) {
    result.feed = false;
    result.feedError = String(e);
  }
  return result;
}

function allLive(r) {
  return Object.values(r.markers).every(Boolean) && r.feed === true;
}

let last = null;
while (Date.now() < DEADLINE) {
  last = await attempt();
  if (allLive(last)) {
    console.log('DEPLOY VERIFIED at', new Date().toISOString());
    console.log(JSON.stringify(last, null, 2));
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 15000));
}
console.log('DEPLOY NOT VERIFIED within wait window');
console.log(JSON.stringify(last, null, 2));
process.exit(1);
