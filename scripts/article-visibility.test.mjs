import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { publicArticleSources } from '../src/lib/article-sources.mjs';

test('only published articles reach lookups, RSS and both text exports', t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'costnimbus-visibility-'));
  const original = process.cwd();
  t.after(() => {
    process.chdir(original);
    fs.rmSync(root, { recursive: true, force: true });
  });
  process.chdir(root);
  fs.mkdirSync('src/content', { recursive: true });
  fs.mkdirSync('public');

  const fixture = (file, flag, title = file.split('.')[0]) => {
    const front = ['---', 'title: ' + title, 'description: fixture', 'pubDate: 2026-01-01'];
    if (flag !== undefined) front.push('draft: ' + flag);
    fs.writeFileSync(path.join('src/content', file), [...front, '---', 'Body for ' + file].join('\n'));
  };
  fixture('legacy.md');
  fixture('public.mdx', 'false');
  fixture('explicit.md', '" FalSe "');
  fixture('hidden.md', 'true');
  fixture('hidden.mdx', 'false'); // The .md wins, even when withheld.
  fixture('hidden-string.mdx', '" True "');
  fixture('hidden-blank.md', 'false', '"  "');
  fixture('hidden.json', 'false');
  for (const [i, flag] of ['null', 'yes', '1', '[]', '""'].entries()) {
    fixture(`hidden-invalid-${i}.md`, flag);
  }

  const published = ['explicit', 'legacy', 'public'];
  assert.deepEqual(publicArticleSources().map(a => a.slug), published);
  for (const slug of published) assert.equal(publicArticleSources(slug)[0].slug, slug);
  for (const slug of ['hidden', 'hidden-string', 'hidden-blank', 'hidden-invalid-0', 'absent']) {
    assert.deepEqual(publicArticleSources(slug), []);
  }

  const run = script => spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url))],
    { cwd: root, encoding: 'utf8' });
  const generated = run('./generate-build-assets.mjs');
  assert.equal(generated.status, 0, generated.stderr);
  for (const name of ['feed.xml', 'llms.txt', 'llms-full.txt']) {
    const text = fs.readFileSync(path.join('public', name), 'utf8');
    assert.doesNotMatch(text, /hidden/);
    for (const slug of published) assert.ok(text.includes('/article/' + slug), name + ' missing ' + slug);
  }
  const verified = run('./verify-feed.mjs');
  assert.equal(verified.status, 0, verified.stderr);

  // A leaked draft substituted for a public item preserves the item count.
  const rss = fs.readFileSync('public/feed.xml', 'utf8');
  fs.writeFileSync('public/feed.xml', rss.replaceAll('/article/legacy/', '/article/hidden/'));
  const invalid = run('./verify-feed.mjs');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /outside the public article list/);
});

test('built routes and article indexes reject extra and substituted drafts without logging their slugs', t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'costnimbus-static-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name, value) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), {recursive:true});
    fs.writeFileSync(path.join(root, name), value);
  };
  const run = () => spawnSync(process.execPath, [fileURLToPath(new URL('./verify-static-articles.mjs', import.meta.url))],
    {cwd:root, encoding:'utf8'});
  write('src/content/item.md', '---\ntitle: Example\n---\nBody');
  write('src/content/withheld-fixture.md', '---\ntitle: Unreleased\ndraft: true\n---\nBody');
  write('dist/article/item/index.html','Example');
  const url = 'https://costnimbus.com/article/item';
  const indexes = {
    'dist/sitemap.xml': '<loc>' + url + '</loc>',
    'dist/feed.xml': '<link>' + url + '/</link>',
    'dist/llms.txt': '- [Example](' + url + '): summary',
    'dist/llms-full.txt': 'Source: ' + url + '\n',
  };
  for (const [name, value] of Object.entries(indexes)) write(name, value);
  assert.equal(run().status, 0);
  const rejected = () => {
    const {status, stdout, stderr} = run();
    assert.equal(status, 1);
    assert.doesNotMatch(stdout + stderr, /withheld-fixture/);
  };
  for (const [name, value] of Object.entries(indexes)) {
    write(name, value.replace('/item', '/withheld-fixture'));
    rejected();
    write(name, value);
  }
  write('dist/article/withheld-fixture/index.html', 'Unreleased');
  rejected();
});
