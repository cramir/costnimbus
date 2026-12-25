import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export function isPublic(data) {
  if (typeof data.title !== 'string' || !data.title.trim()) return false;
  // Preserve legacy articles. An explicit flag must unambiguously mean public.
  return !Object.hasOwn(data, 'draft') || data.draft === false ||
    (typeof data.draft === 'string' && data.draft.trim().toLowerCase() === 'false');
}

/** @param {string} [onlySlug] Limit direct requests to one file. */
export function publicArticleSources(onlySlug) {
  const dir = path.join(process.cwd(), 'src/content');
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }

  const articles = [];
  const seen = new Set();
  // Pick .md before .mdx for a shared slug, even when the .md is private.
  for (const name of names.sort()) {
    if (!/\.mdx?$/.test(name)) continue;
    const slug = name.replace(/\.mdx?$/, '');
    if (!slug || (onlySlug !== undefined && slug !== onlySlug) || seen.has(slug)) continue;
    seen.add(slug);
    const { data, content } = matter(fs.readFileSync(path.join(dir, name), 'utf8'));
    if (!isPublic(data)) continue;
    const publishDate = data.publishDate || (data.pubDate instanceof Date
      ? data.pubDate.toISOString().split('T')[0]
      : typeof data.pubDate === 'string' ? data.pubDate : '');
    articles.push({ slug, data, publishDate, content });
  }
  return articles;
}
