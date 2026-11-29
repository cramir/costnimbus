#!/usr/bin/env node
// Monthly rate-drift watcher (pipeline improvement P1, approved 2026-11-29).
// Compares three layers and reports drift:
//   1. repo: the calculator source must contain every manifest value
//   2. live: the deployed site chunks must serve every manifest value
//   3. dataset: the latest price-index entry must match the manifest
// Usage:
//   node scripts/check-rate-drift.mjs            report only
//   node scripts/check-rate-drift.mjs --record   append a dated dataset entry when the manifest differs from the latest entry
// Exit codes: 0 = clean (or drift recorded), 1 = repo or live mismatch (broken state).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'rate-manifest.json'), 'utf8'));
const DATASET = process.env.PRICE_INDEX_DATASET || '/home/lag/.openclaw/workspace-content/data/siem-price-index.json';
const RECORD = process.argv.includes('--record');

function numForms(value) {
  const forms = new Set([value]);
  const n = Number(value);
  if (!Number.isNaN(n)) forms.add(String(n));
  return [...forms];
}

function checkText(text) {
  const missing = [];
  for (const m of MANIFEST.markers) {
    if (!numForms(m.value).some((v) => text.includes(v))) missing.push(m.label + ' (' + m.value + ')');
  }
  return missing;
}

function loadDataset() {
  if (!fs.existsSync(DATASET)) return null;
  return JSON.parse(fs.readFileSync(DATASET, 'utf8'));
}

async function fetchLive() {
  const res = await fetch(MANIFEST.site + MANIFEST.page);
  const html = await res.text();
  const chunks = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"'\s>]+\.js/g)].map((x) => x[0]))].slice(0, 25);
  let bodies = '';
  for (const c of chunks) {
    try {
      const r = await fetch(MANIFEST.site + c);
      bodies += await r.text();
    } catch (e) {}
  }
  return { status: res.status, chunkCount: chunks.length, body: bodies };
}

function datasetDiff(dataset) {
  if (!dataset || !Array.isArray(dataset.entries) || dataset.entries.length === 0) {
    return { changed: MANIFEST.markers.map((m) => m.label + ': absent -> ' + m.value), latest: null };
  }
  const latest = dataset.entries[dataset.entries.length - 1];
  const latestByLabel = new Map(latest.markers.map((m) => [m.label, m.value]));
  const changed = [];
  for (const m of MANIFEST.markers) {
    if (latestByLabel.get(m.label) !== m.value) {
      changed.push(m.label + ': ' + (latestByLabel.get(m.label) || 'absent') + ' -> ' + m.value);
    }
  }
  return { changed, latest };
}

function recordEntry(dataset, liveMissing) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = {
    date: today,
    markers: MANIFEST.markers.map((m) => ({ label: m.label, value: m.value })),
    source: 'rate-drift watcher (scripts/check-rate-drift.mjs --record)',
    liveVerified: liveMissing.length === 0,
  };
  if (!dataset) dataset = { schemaVersion: 1, description: 'SIEM list-price index, feeds idea N1', entries: [] };
  dataset.entries.push(entry);
  fs.writeFileSync(DATASET, JSON.stringify(dataset, null, 2) + '\n');
  return entry;
}

const repoMissing = checkText(fs.readFileSync(path.join(ROOT, MANIFEST.repoFile), 'utf8'));
const live = await fetchLive();
const liveMissing = checkText(live.body);
const dataset = loadDataset();
const diff = datasetDiff(dataset);
const report = {
  date: new Date().toISOString(),
  page: MANIFEST.site + MANIFEST.page,
  repoMissing: repoMissing,
  live: { status: live.status, chunks: live.chunkCount, missing: liveMissing },
  dataset: { path: DATASET, changed: diff.changed, latestDate: diff.latest ? diff.latest.date : null },
};
if (RECORD && diff.changed.length > 0) {
  report.recorded = recordEntry(dataset, liveMissing);
}
console.log(JSON.stringify(report, null, 2));
const broken = repoMissing.length > 0 || liveMissing.length > 0;
process.exit(broken ? 1 : 0);
