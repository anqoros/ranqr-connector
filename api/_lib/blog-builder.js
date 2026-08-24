const { escAttr, pageShell, SITE_URL } = require('./template');

function slugify(input) {
  return String(input)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function uniqueSlug(desired, existingSlugs) {
  let slug = slugify(desired) || 'article';
  if (!existingSlugs.has(slug)) return slug;
  let n = 2;
  while (existingSlugs.has(`${slug}-${n}`)) n += 1;
  return `${slug}-${n}`;
}

function readTimeFor(wordCount) {
  return `${Math.max(1, Math.round(wordCount / 220))} min read`;
}

function faqHtml(items) {
  if (!items || !items.length) return '';
  const rows = items
    .map((f) => `<details><summary>${escAttr(f.question)}</summary><p>${escAttr(f.answer)}</p></details>`)
    .join('');
  return `<div class="faq">${rows}</div>`;
}

function faqSchemaNode(items) {
  if (!items || !items.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

// post: { slug, title, meta_description, body_html, faq_items, date, read, status }
function renderPostPage(post) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  const canonicalUrl = post.status === 'draft' ? `${url}?preview=1` : url;
  const schemaGraph = [
    {
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.meta_description,
      datePublished: post.date,
      dateModified: post.date,
    },
  ];
  const faqNode = faqSchemaNode(post.faq_items);
  if (faqNode) schemaGraph.push(faqNode);

  const body = `<div class="wrap">
  <div class="eyebrow">${escAttr(post.date)}</div>
  <h1>${escAttr(post.title)}</h1>
  <p class="dek">${escAttr(post.meta_description)}</p>
  <div class="meta">${escAttr(post.read)}</div>
  <div class="post-body">${post.body_html}</div>
  ${faqHtml(post.faq_items)}
</div>`;

  return pageShell({
    title: `${post.title}`,
    metaDescription: post.meta_description,
    canonicalUrl,
    bodyHtml: body,
    noindex: post.status === 'draft',
    schemaGraph,
  });
}

function renderIndexPage(posts) {
  const published = posts.filter((p) => p.status === 'published');
  const items = published
    .map(
      (p) => `<a class="list-item" href="/blog/${p.slug}">
  <div class="list-meta">${escAttr(p.date)} &middot; ${escAttr(p.read)}</div>
  <div class="list-title">${escAttr(p.title)}</div>
  <p class="list-dek">${escAttr(p.meta_description)}</p>
</a>`
    )
    .join('');

  const body = `<div class="wrap-wide">
  <div class="eyebrow">Blog</div>
  <h1>Latest posts</h1>
  ${items || '<p class="dek">No posts published yet.</p>'}
</div>`;

  return pageShell({
    title: 'Blog',
    metaDescription: 'Latest posts.',
    canonicalUrl: `${SITE_URL}/blog`,
    bodyHtml: body,
  });
}

module.exports = { slugify, uniqueSlug, readTimeFor, renderPostPage, renderIndexPage };
