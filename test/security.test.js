// Attacks the endpoints with Blob storage faked in memory. Run: npm test
const { test } = require('node:test');
const assert = require('node:assert');
const Module = require('module');

const KEY = 'k'.repeat(32);
process.env.RANQR_API_KEY = KEY;
process.env.SITE_URL = 'https://site.test';

let stored = null;
let storageReads = 0;
const fakeBlob = {
  get: async () => { storageReads += 1; return stored && { statusCode: 200, stream: new Response(stored).body }; },
  put: async (_name, text) => { stored = text; },
};
const load = Module._load;
Module._load = (id, ...rest) => (id === '@vercel/blob' ? fakeBlob : load(id, ...rest));

const publish = require('../api/ranqr-publish');
const page = require('../api/blog-post');
const index = require('../api/blog-index');

async function call(handler, req) {
  const out = { status: 200, headers: {} };
  const res = {
    setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
    status: (s) => { out.status = s; return res; },
    json: (b) => { out.body = b; return res; },
    send: (b) => { out.body = b; return res; },
  };
  await handler({ method: 'GET', headers: {}, query: {}, ...req }, res);
  return out;
}
const post = (body, key = KEY) =>
  call(publish, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body });
const article = (over) => ({ title: 'T', meta_description: 'D', body_markdown: 'Hello', ...over });

test('nobody can publish without the exact key', async () => {
  for (const h of [undefined, '', 'Bearer', 'Bearer ', 'Bearer x', `Basic ${KEY}`, `Bearer ${KEY}x`, `Bearer ${KEY.slice(1)}`]) {
    const r = await call(publish, { method: 'POST', headers: h === undefined ? {} : { authorization: h }, body: article() });
    assert.equal(r.status, 401, String(h));
  }
});

test('a missing or short key locks the endpoint instead of opening it', async () => {
  for (const weak of ['', 'admin', 'password123']) {
    process.env.RANQR_API_KEY = weak;
    const r = await post(article(), weak);
    process.env.RANQR_API_KEY = KEY;
    assert.equal(r.status, 401, JSON.stringify(weak));
  }
});

test('no article field can inject code into a visitor page', async () => {
  const evil = [
    '<script>alert(1)</script>', '</script><script>alert(1)</script>', '"><img src=x onerror=alert(1)>',
    "' onmouseover='alert(1)", '</style><svg onload=alert(1)>', '</title><script>alert(1)</script>',
    '[x](javascript:alert(1))', '[x](JaVaScRiPt:alert(1))', '[x](data:text/html,<script>alert(1)</script>)',
    '[x](https://a.test/" onmouseover="alert(1))', '[**x**](https://a.test/**"onclick=alert(1)**)',
    '`[x](https://a.test/`"onclick=alert(1)`)`', '## <img src=x onerror=alert(1)>', '- <iframe src=//evil.test>',
  ];
  const allowed = new Set('html head meta title link style script body header div a nav main h1 h2 h3 p ul li b em code details summary footer'.split(' '));
  for (const e of evil) {
    const made = await post(article({ title: e, meta_description: e, body_markdown: e, slug: e, faq_items: [{ question: e, answer: e }] }));
    assert.equal(made.status, 201);
    const pages = [await call(page, { query: { slug: made.body.id } }), await call(index, {})];
    for (const { body, status } of pages) {
      assert.equal(status, 200);
      for (const [, tag, attrs] of body.matchAll(/<([a-z][a-z0-9]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*\/?>/gi)) {
        assert.ok(allowed.has(tag.toLowerCase()), `${tag} from ${e}`);
        for (const [, name] of attrs.matchAll(/\s([^\s=>"]+)(?:="[^"]*")?/g)) assert.ok(!/^on/i.test(name), `${name} from ${e}`);
        assert.ok(!/href="\s*(javascript|data|vbscript):/i.test(attrs), `${attrs} from ${e}`);
      }
      const scripts = [...body.matchAll(/<script\b[^>]*>/gi)].map((m) => m[0]);
      assert.ok(scripts.every((s) => s === '<script type="application/ld+json">') && scripts.length <= 1, e);
      assert.ok(!/<(img|iframe|svg)/i.test(body), e);
    }
  }
});

test('a stranger cannot read a draft, but the returned preview link works', async () => {
  const made = await post(article({ title: 'Secret launch', status: 'draft' }));
  for (const preview of [undefined, '', '1', 'true', ['1']]) {
    const r = await call(page, { query: { slug: made.body.id, preview } });
    assert.equal(r.status, 404, String(preview));
  }
  const url = new URL(made.body.published_url);
  const ok = await call(page, { query: { slug: made.body.id, preview: url.searchParams.get('preview') } });
  assert.equal(ok.status, 200);
  assert.match(ok.headers['cache-control'] || '', /private|no-store/);
  assert.ok(!(await call(index, {})).body.includes('Secret launch'));
});

test('a flood of page views does not hit storage every time', async () => {
  storageReads = 0;
  for (let i = 0; i < 200; i += 1) {
    await call(index, {});
    await call(page, { query: { slug: `nope-${i}` } });
  }
  assert.ok(storageReads <= 2, `storage read ${storageReads} times`);
});

test('pages carry browser protections', async () => {
  const { headers } = await call(index, {});
  assert.match(headers['content-security-policy'] || '', /default-src 'none'/);
  assert.match(headers['content-security-policy'] || '', /frame-ancestors 'none'/);
  assert.equal(headers['x-content-type-options'], 'nosniff');
});

test('broken input gets a clean 400 and never damages saved posts', async () => {
  const before = stored;
  for (const bad of [{ title: {} }, { body_markdown: ['x'] }, { title: 5 }, { slug: {} }]) {
    const r = await post(article(bad));
    assert.equal(r.status, 400, JSON.stringify(bad));
  }
  assert.equal(stored, before);
  assert.equal((await post(article({ faq_items: [null, { question: 'Q' }, 'x'] }))).status, 201);
});

test('publishing reads the latest list, so quick publishes keep every article', async () => {
  const before = stored ? JSON.parse(stored).length : 0;
  const slugs = new Set();
  for (let i = 0; i < 5; i += 1) slugs.add((await post(article({ title: 'Same title' }))).body.id);
  assert.equal(slugs.size, 5);
  assert.equal(JSON.parse(stored).length, before + 5);
});
