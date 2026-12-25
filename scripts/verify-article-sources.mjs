// Check the index before committing or the filesystem before building.
// Do not disclose paths, front matter, parser messages or Git errors.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { isPublic } from '../src/lib/article-sources.mjs';

const root = 'src/content';
const git = (...args) => execFileSync('git', args, {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  const staged = process.argv.includes('--staged');
  const names = staged
    ? git('ls-files', '--cached', '-z', '--', root).split('\0')
    : fs.readdirSync(root, { recursive: true }).map(name => root + '/' + name);
  for (const name of names) {
    if (!/\.mdx?$/i.test(name)) continue;
    if (!staged && !fs.lstatSync(name).isFile()) throw Error();
    const raw = staged ? git('cat-file', 'blob', ':' + name) : fs.readFileSync(name, 'utf8');
    // Only allow data front matter. Never evaluate a JavaScript header.
    if (!/^\uFEFF?---[ \t]*(?:ya?ml|json)?[ \t]*\r?\n/i.test(raw) || !isPublic(matter(raw).data)) {
      throw Error();
    }
  }
} catch {
  console.error('Article source check failed. Keep drafts outside this project and check article metadata.');
  process.exitCode = 1;
}
