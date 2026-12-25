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

test('source guard rejects drafts, hidden duplicate slugs and invalid metadata without revealing content', t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'costnimbus-sources-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'src/content');
  fs.mkdirSync(dir, {recursive:true});
  const run = () => spawnSync(process.execPath, [fileURLToPath(new URL('./verify-article-sources.mjs', import.meta.url))],
    {cwd:root, encoding:'utf8'});
  fs.writeFileSync(path.join(dir, 'legacy.md'), '---\ntitle: Example\n---\nBody');
  fs.writeFileSync(path.join(dir, 'public.mdx'), '---\ntitle: Example\ndraft: " FalSe "\n---\nBody');
  assert.equal(run().status, 0);
  fs.mkdirSync(path.join(dir, 'nested'));
  for (const [file, flag] of [
    ['private-file.md', 'true'], ['legacy.mdx', '"True"'], ['nested/private-file.mdx', 'null'],
    ['private-file.mdx', '[private-parse-error'], ['private-file.MD', 'yes'],
  ]) {
    const target = path.join(dir, file);
    fs.writeFileSync(target, '---\ntitle: private-title\ndraft: ' + flag + '\n---\nprivate-body');
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Article source check failed/);
    assert.doesNotMatch(result.stdout + result.stderr, /private-|legacy\.mdx/);
    fs.unlinkSync(target);
  }
});

test('the staged check reads the index even when the working copy differs', t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'costnimbus-staged-'));
  t.after(() => fs.rmSync(root, { recursive:true, force:true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  const run = (cmd, args) => spawnSync(cmd, args, {cwd: root, encoding:'utf8', env});
  const stage = () => assert.equal(run('git', ['add','--','src/content']).status, 0);
  const verify = () => run(process.execPath, [
    fileURLToPath(new URL('./verify-article-sources.mjs', import.meta.url)), '--staged'
  ]);
  assert.equal(run('git', ['init','--quiet']).status, 0);
  fs.mkdirSync(path.join(root,'src/content'), {recursive:true});
  const file = path.join(root,'src/content/example.mdx');
  const write = flag => fs.writeFileSync(file, '---\ntitle: Staged sample\ndraft: '+flag+'\n---\nSample body');
  write(true);
  stage();
  write(false);
  const blocked = verify();
  assert.equal(blocked.status, 1);
  assert.doesNotMatch(blocked.stdout + blocked.stderr, /Sample body|Staged sample|example\.mdx/);
  stage();
  write(true);
  assert.equal(verify().status, 0);
});
