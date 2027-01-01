#!/usr/bin/env node
// Monthly rate-drift watcher (pipeline improvement P1, approved 2026-11-29).
// Compares three layers and reports drift:
//   1. repo: the calculator source must bind every rate to the expected platform field
//   2. live: the deployed site chunks must contain those same platform fields
//   3. dataset: the latest price-index entry must match the manifest
// Usage:
//   node scripts/check-rate-drift.mjs            report only
//   node scripts/check-rate-drift.mjs --record   append a dated dataset entry when the manifest differs from the latest entry
// Exit codes: 0 = clean (or drift recorded), 1 = repo or live mismatch, 2 = index differs in report mode.
import fs from 'node:fs';
import ts from 'typescript';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchLive, rateMatches } from './siem-live.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'rate-manifest.json'), 'utf8'));
const DATASET = process.env.PRICE_INDEX_DATASET || path.join(homedir(), '.openclaw/workspace-content/data/siem-price-index.json');
const RECORD = process.argv.includes('--record');

function missingRates(texts, kind) {
  const matches = rateMatches(MANIFEST.markers, texts, kind);
  return MANIFEST.markers.filter((_, i) => !matches[i]).map(m => m.label + ' (' + m.value + ')');
}

function loadDataset() {
  if (!fs.existsSync(DATASET)) return null;
  return JSON.parse(fs.readFileSync(DATASET, 'utf8'));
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

const source = fs.readFileSync(path.join(ROOT, MANIFEST.repoFile), 'utf8');
const repoMissing = missingRates([source], ts.ScriptKind.TSX);
const live = await fetchLive(MANIFEST);
const liveMissing = live.verified ? missingRates(live.bundles) : null;
const dataset = loadDataset();
const diff = datasetDiff(dataset);
const report = {
  date: new Date().toISOString(),
  page: MANIFEST.site + MANIFEST.page,
  repoMissing: repoMissing,
  live: {
    status: live.status, chunks: live.chunkCount, loaded: live.loaded, failed: live.failed,
    verified: live.verified, ratesMatch: live.verified ? liveMissing.length === 0 : null,
    missing: liveMissing, error: live.error,
  },
  dataset: { path: DATASET, changed: diff.changed, latestDate: diff.latest ? diff.latest.date : null },
};
const broken = !MANIFEST.markers.length || !live.verified || repoMissing.length > 0 || liveMissing.length > 0;
if (RECORD && !broken && diff.changed.length > 0) {
  report.recorded = recordEntry(dataset, liveMissing);
}
console.log(JSON.stringify(report, null, 2));
process.exitCode = broken ? 1 : !RECORD && diff.changed.length ? 2 : 0;
