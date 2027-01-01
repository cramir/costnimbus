import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

test('the calculator directory and homepage cover each calculator route exactly once', () => {
  const root = new URL('../src/app/calculators/', import.meta.url);
  const catalogue = JSON.parse(readFileSync(new URL('../src/lib/calculators.json', import.meta.url)));
  const routes = readdirSync(root).filter(slug => existsSync(new URL(slug + '/page.tsx', root)));
  assert.deepEqual(catalogue.map(c => c.href).sort(), routes.map(slug => '/calculators/' + slug).sort());
  for (const entry of catalogue) {
    assert.ok(entry.description && entry.title && entry.tags.length);
  }
});
