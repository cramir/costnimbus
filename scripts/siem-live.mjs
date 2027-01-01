import ts from 'typescript';

// Shared by deploy verification and the rate watcher. Never execute remote code.
const NEXT_CHUNK = /^\/_next\/static\/(?:immutable\/)?chunks\/.+\.js$/;
const MAX_CHUNKS = 25;
const BATCH_SIZE = 5;

// Read only literal properties of the platform records, in TSX or in built
// JavaScript. Never execute a remote bundle. Fail closed on ambiguous results.
export function rateMatches(markers, texts, kind = ts.ScriptKind.JS) {
  const records = new Map();
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const fields = new Map();
      let ambiguous = false;
      for (const prop of node.properties) {
        const key = prop.name?.text;
        if (!ts.isPropertyAssignment(prop) || !key || fields.has(key)) ambiguous = true;
        else fields.set(key, prop.initializer);
      }
      const id = fields.get('id');
      if (fields.has('model') && id && ts.isStringLiteral(id) && markers.some(m => m.platform === id.text)) {
        records.set(id.text, ambiguous || records.has(id.text) ? null : fields);
      }
    }
    ts.forEachChild(node, visit);
  }
  for (const text of texts) {
    if (!markers.some(m => text.includes(m.field))) continue;
    const file = ts.createSourceFile('calculator', text, ts.ScriptTarget.Latest, false, kind);
    if (file.parseDiagnostics.length) return markers.map(() => false);
    visit(file);
  }
  return markers.map(({ platform, field, value, model = 'per-gb' }) => {
    const record = records.get(platform);
    const rate = record?.get(field);
    return record?.get('model')?.text === model && !!rate && ts.isNumericLiteral(rate)
      && /^\d+(?:\.\d+)?$/.test(value) && Number(rate.text) === Number(value);
  });
}

function chunkUrls(html, page) {
  const urls = new Set();
  const scripts = /<script\b[^>]*?\ssrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;
  for (const [, dq, sq, raw] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(scripts)) {
    const url = new URL((dq || sq || raw).replaceAll('&amp;', '&'), page);
    if (!NEXT_CHUNK.test(url.pathname)) continue;
    if (url.origin !== page.origin || url.username || url.password) throw Error('Unexpected chunk origin');
    url.hash = '';
    urls.add(url.href);
    if (urls.size > MAX_CHUNKS) throw Error('Too many Next.js bundles');
  }
  if (!urls.size) throw Error('No Next.js bundles found');
  return urls;
}

async function load(url, type, signal) {
  const timeout = AbortSignal.timeout(9000);
  const res = await fetch(url, { redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (res.status !== 200) throw Object.assign(Error('HTTP ' + res.status), { status: res.status });
  if (!type.test(res.headers.get('content-type') || '')) throw Error('Unexpected content type');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of res.body) {
    bytes += chunk.length;
    if (bytes > 4 * 1024 * 1024) throw Error('Response too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text.trim()) throw Error('Empty response');
  return text;
}

async function loadBundle(url, signal) {
  const js = await load(url, /^(?:text|application)\/(?:x-)?(?:java|ecma)script\b/i, signal);
  if (/^\s*</.test(js)) throw Error('Expected JavaScript, got markup');
  return js;
}

export async function fetchLive(manifest, signal = AbortSignal.timeout(30000)) {
  const page = new URL(manifest.page, manifest.site);
  const result = { status: null, chunkCount: 0, loaded: 0, failed: 0, verified: false, body: '' };
  try {
    const html = await load(page.href, /^text\/html\b/i, signal);
    result.status = 200;
    if (/<(?:title|h1)\b[^>]*>\s*(?:[45]\d\d\b|not found|access denied|server error)/i.test(html)) {
      throw Error('Unexpected error page');
    }
    const urls = [...chunkUrls(html, page)];
    result.chunkCount = urls.length;
    const bodies = [];
    for (let i = 0; i < urls.length; i += BATCH_SIZE) {
      signal.throwIfAborted();
      const batch = urls.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(batch.map(url => loadBundle(url, signal)));
      for (const item of results) {
        if (item.status === 'fulfilled') {
          result.loaded++;
          bodies.push(item.value);
        } else {
          result.failed++;
          result.error ??= item.reason?.message || 'Bundle unavailable';
        }
      }
    }
    // A complete fetch can still reveal rate drift. Never compare a partial set.
    if (result.failed) return result;
    result.bundles = bodies;
    result.body = bodies.join('\n');
    result.verified = true;
  } catch (e) {
    result.status ??= e.status || null;
    result.error = e.message;
  }
  return result;
}

export async function checkFeed(manifest, signal) {
  const url = new URL(manifest.feed || '/feed.xml', manifest.site);
  const xml = await load(url.href, /^(?:application|text)\/(?:rss\+)?xml\b/i, signal);
  return /^\s*(?:<\?xml[^>]*>\s*)?<rss\b/i.test(xml) && /<item\b[^>]*>[\s\S]*?<\/item>/i.test(xml);
}
