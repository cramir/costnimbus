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
import { fetchLive, rateMatches, checkFeed } from './siem-live.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'rate-manifest.json'), 'utf8'));

function waitMs() {
  const i = process.argv.indexOf('--wait');
  if (i !== -1 && process.argv[i + 1]) return Number(process.argv[i + 1]) * 1000;
  return 300000;
}
const DEADLINE = Date.now() + waitMs();

async function attempt() {
  const signal = AbortSignal.timeout(Math.max(1, Math.min(30000, DEADLINE - Date.now())));
  const live = await fetchLive(MANIFEST, signal);
  const result = {
    markers: {}, feed: false, pageStatus: live.status, chunkCount: live.chunkCount,
    loaded: live.loaded, failed: live.failed, bundlesVerified: live.verified,
  };
  if (live.error) result.pageError = live.error;
  if (live.verified) {
    const matches = rateMatches(MANIFEST.markers, live.bundles);
    MANIFEST.markers.forEach((m, i) => { result.markers[m.label] = matches[i]; });
  }
  try {
    result.feed = await checkFeed(MANIFEST, signal);
  } catch (e) {
    result.feedError = String(e);
  }
  return result;
}

function allLive(r) {
  return r.bundlesVerified && !r.pageError && r.pageStatus === 200 && r.chunkCount > 0 &&
    MANIFEST.markers.length > 0 && Object.values(r.markers).every(Boolean) && r.feed;
}

let last = null;
while (Date.now() < DEADLINE) {
  last = await attempt();
  if (allLive(last)) {
    console.log('DEPLOY VERIFIED at', new Date().toISOString());
    console.log(JSON.stringify(last, null, 2));
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, Math.min(15000, Math.max(0, DEADLINE - Date.now()))));
}
console.log('DEPLOY NOT VERIFIED within wait window');
console.log(JSON.stringify(last, null, 2));
process.exit(1);
