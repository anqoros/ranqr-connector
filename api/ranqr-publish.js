// Receiving endpoint for Ranqr's generic "custom_api" publisher — the
// no-database, no-GitHub-token variant. Storage is a single Vercel Blob
// JSON file (see _lib/blob-store.js), which Vercel provisions automatically
// when this template is deployed via its one-click Deploy Button, so the
// only credential a non-technical user ever has to type in by hand is the
// Ranqr API key itself.
//
// Protocol matches ranqr/publishers/custom_api.py exactly: GET is a bearer
// token connection test, POST publishes an article.

const crypto = require('crypto');
const { markdownToHtml } = require('./_lib/markdown');
const { sanitizeArticle } = require('./_lib/sanitize');
const { slugify, uniqueSlug, readTimeFor } = require('./_lib/blog-builder');
const { readPosts, writePosts } = require('./_lib/blob-store');
const { SITE_URL } = require('./_lib/template');

function checkAuth(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(process.env.RANQR_API_KEY || '');
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  if (!checkAuth(req)) {
    return res.status(401).json({ detail: 'Invalid or missing API key' });
  }

  if (req.method === 'GET') {
    return res.status(200).json({ connected: true });
  }

  try {
    const body = req.body || {};
    const { title, meta_description: metaDescription, body_markdown: bodyMarkdown } = body;
    const status = body.status === 'draft' ? 'draft' : 'published';

    if (!title || !metaDescription || !bodyMarkdown) {
      return res.status(400).json({ detail: 'title, meta_description and body_markdown are required' });
    }

    const sanitized = sanitizeArticle({
      title,
      meta_description: metaDescription,
      body_markdown: bodyMarkdown,
      faq_items: Array.isArray(body.faq_items) ? body.faq_items : [],
    });

    const posts = await readPosts();
    const existingSlugs = new Set(posts.map((p) => p.slug));
    const desiredSlug = body.slug && String(body.slug).trim() ? body.slug : sanitized.title;
    const slug = uniqueSlug(desiredSlug, existingSlugs);

    const bodyHtml = markdownToHtml(sanitized.body_markdown);
    const wordCount = sanitized.body_markdown.split(/\s+/).filter(Boolean).length;

    const newPost = {
      slug,
      title: sanitized.title,
      meta_description: sanitized.meta_description,
      date: todayIso(),
      read: readTimeFor(wordCount),
      body_html: bodyHtml,
      faq_items: sanitized.faq_items,
      status,
    };

    await writePosts([newPost, ...posts]);

    const publishedUrl =
      status === 'published' ? `${SITE_URL}/blog/${slug}` : `${SITE_URL}/blog/${slug}?preview=1`;

    return res.status(201).json({ published_url: publishedUrl, status, id: slug });
  } catch (err) {
    console.error('ranqr-publish error:', err.message);
    return res.status(500).json({ detail: 'Internal error publishing article' });
  }
};
