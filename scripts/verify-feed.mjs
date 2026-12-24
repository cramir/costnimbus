// Verifies the generated RSS feed. Default target: public/feed.xml.
// Usage: node scripts/verify-feed.mjs [feed.xml path]
// Exits 1 with a FAIL list on any problem. Wired into npm run build so a
// broken feed fails the build instead of shipping silently.

import fs from 'fs';
import path from 'path';
import { publicArticleSources } from '../src/lib/article-sources.mjs';

const feedPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(process.cwd(), 'public/feed.xml');

const problems = [];

let xml;
try {
  xml = fs.readFileSync(feedPath, 'utf8');
} catch {
  console.error(`FAIL: cannot read ${feedPath}`);
  console.error('Run node scripts/generate-build-assets.mjs first.');
  process.exit(1);
}

const trimmed = xml.trim();

// Channel level
if (!trimmed.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) problems.push('missing XML declaration');
if (!/<rss version="2\.0"/.test(trimmed)) problems.push('missing rss 2.0 root element');
if (!/<atom:link href="[^"]*\/feed\.xml" rel="self"/.test(trimmed)) problems.push('missing atom self link');
for (const f of ['<title>', '<link>', '<description>', '<language>', '<lastBuildDate>']) {
  if (!trimmed.includes(f)) problems.push(`channel missing ${f}`);
}

// Items
const items = trimmed.match(/<item>[\s\S]*?<\/item>/g) || [];
if (items.length === 0) problems.push('feed has zero items');

const linkPattern = /<link>(https:\/\/costnimbus\.com\/article\/[a-z0-9-]+\/)<\/link>/;
const guidPattern = /<guid isPermaLink="true">([^<]+)<\/guid>/;
const titlePattern = /<title>([\s\S]*?)<\/title>/;
const descPattern = /<description>([\s\S]*?)<\/description>/;
const pubDatePattern = /<pubDate>([^<]+)<\/pubDate>/;
const bareAmp = /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/;

const seenLinks = new Set();
let prevTime = Infinity;

items.forEach((item, i) => {
  const n = i + 1;
  const title = item.match(titlePattern);
  if (!title || title[1].trim() === '') problems.push(`item ${n}: missing or empty title`);
  const link = item.match(linkPattern);
  if (!link) problems.push(`item ${n}: link does not match /article/<slug>/ pattern`);
  else if (seenLinks.has(link[1])) problems.push(`item ${n}: duplicate link ${link[1]}`);
  else seenLinks.add(link[1]);
  const guid = item.match(guidPattern);
  if (!guid || !link || guid[1] !== link[1]) problems.push(`item ${n}: guid missing or not equal to link`);
  const desc = item.match(descPattern);
  if (!desc || desc[1].trim() === '') problems.push(`item ${n}: missing or empty description`);
  const pubDate = item.match(pubDatePattern);
  if (!pubDate) {
    problems.push(`item ${n}: missing pubDate (article frontmatter needs a date)`);
  } else {
    const t = Date.parse(pubDate[1]);
    if (Number.isNaN(t)) problems.push(`item ${n}: pubDate does not parse: ${pubDate[1]}`);
    else {
      if (t > prevTime) problems.push(`item ${n}: pubDate is newer than the previous item (feed must be newest first)`);
      prevTime = t;
    }
  }
  if (bareAmp.test(item)) problems.push(`item ${n}: unescaped ampersand`);
});

// A matching count alone cannot detect a draft replacing a published article.
const sources = publicArticleSources();
const expected = new Set(sources.map(({ slug }) => `https://costnimbus.com/article/${slug}/`));
if (items.length !== expected.size) {
  problems.push(`item count ${items.length} != public article count ${expected.size}`);
}
if ([...seenLinks].some(link => !expected.has(link))) {
  problems.push('feed contains a link outside the public article list');
}

if (problems.length > 0) {
  console.error(`FAIL: ${feedPath}`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(`ok ${feedPath}`);
console.log(`  items: ${items.length} (matches ${expected.size} public articles), all dated, newest first`);
console.log('  channel: rss 2.0 + atom self link + core fields present');
console.log('  per item: title, link, guid, description, pubDate, escaping all pass');
