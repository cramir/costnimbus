// Verify the generated site, including paths that can bypass the article reader.
// Report only counts and surfaces so the build log cannot reveal withheld articles.
import fs from 'node:fs';
import path from 'node:path';
import { publicArticleSources } from '../src/lib/article-sources.mjs';

const allowed = new Set(publicArticleSources().map(a => a.slug));
const read = name => fs.readFileSync(path.join('dist', name), 'utf8');

function compare(label, values) {
  const actual = new Set(values);
  if (!allowed.size || values.length !== allowed.size || actual.size !== allowed.size ||
      [...allowed].some(slug => !actual.has(slug))) {
    throw new Error(label + ' does not match the public article list');
  }
}

const routes = fs.readdirSync('dist/article', { withFileTypes: true })
  .filter(e => e.isDirectory()).map(e => e.name);
compare('Article directories', routes);
compare('Article pages', routes.filter(slug => fs.existsSync(path.join('dist/article', slug, 'index.html'))));
const surfaces = [
  ['sitemap.xml', /<loc>https:\/\/costnimbus\.com\/article\/([^/<]+)\/?<\/loc>/g],
  ['feed.xml', /<link>https:\/\/costnimbus\.com\/article\/([^/<]+)\/?<\/link>/g],
  ['llms.txt', /^- \[.*?\]\(https:\/\/costnimbus\.com\/article\/([^/)]+)\/?\):/gm],
  ['llms-full.txt', /^Source: https:\/\/costnimbus\.com\/article\/([^/\s]+)\/?$/gm],
];
for (const [name,pattern] of surfaces) {
  compare(name, [...read(name).matchAll(pattern)].map(m => m[1]));
}
console.log('Verified static pages, sitemap, RSS and both text indexes for %d public articles.', allowed.size);
