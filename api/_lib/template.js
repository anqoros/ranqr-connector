// Generic, brand-neutral page chrome for the blog this connector serves.
// Deliberately minimal and easy to reskin: everything visual reads from the
// CSS custom properties in :root at the top of CSS_BLOCK. Swapping a site's
// look is meant to be "change --accent and --font-sans," not a rebuild.

const SITE_NAME = process.env.SITE_NAME || 'Your Site';
const SITE_URL = (process.env.SITE_URL || 'https://example.com').replace(/\/$/, '');

const CSS_BLOCK = `
  :root {
    --bg: #ffffff; --bg-muted: #f7f7f8; --ink: #16171a; --muted: #5b5e66;
    --line: #e6e6e9; --accent: #2563eb; --accent-ink: #ffffff;
    --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif;
    --radius: 10px;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--font-sans);
         -webkit-font-smoothing: antialiased; line-height: 1.5; }
  a { color: inherit; }
  img { max-width: 100%; display: block; }

  .wrap { width: min(760px, 100% - 40px); margin: 0 auto; }
  .wrap-wide { width: min(1000px, 100% - 40px); margin: 0 auto; }

  header.site { border-bottom: 1px solid var(--line); padding: 20px 0; }
  header.site .wrap-wide { display: flex; justify-content: space-between; align-items: center; }
  .site-name { font-weight: 700; font-size: 18px; text-decoration: none; color: var(--ink); }
  header.site nav a { font-size: 14px; color: var(--muted); text-decoration: none; margin-left: 22px; }
  header.site nav a:hover { color: var(--ink); }

  main { padding: 56px 0 80px; }
  .eyebrow { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent);
             font-weight: 600; margin-bottom: 10px; }
  h1 { font-size: clamp(28px, 4vw, 40px); line-height: 1.15; letter-spacing: -0.02em; margin: 0 0 16px; }
  .dek { font-size: 17px; color: var(--muted); margin: 0 0 8px; max-width: 62ch; }
  .meta { font-size: 13px; color: var(--muted); margin: 18px 0 40px; padding-bottom: 24px;
          border-bottom: 1px solid var(--line); }

  .post-body h2 { font-size: 24px; letter-spacing: -0.01em; margin: 40px 0 14px; }
  .post-body h3 { font-size: 19px; margin: 28px 0 12px; }
  .post-body p { font-size: 17px; line-height: 1.75; color: #2a2b2f; margin: 0 0 18px; }
  .post-body ul { margin: 0 0 20px; padding: 0 0 0 20px; }
  .post-body li { font-size: 16.5px; line-height: 1.7; color: #2a2b2f; margin-bottom: 8px; }
  .post-body code { background: var(--bg-muted); padding: 2px 6px; border-radius: 4px; font-size: 14px; }

  .faq { margin-top: 44px; border-top: 1px solid var(--line); }
  .faq details { border-bottom: 1px solid var(--line); padding: 16px 0; }
  .faq summary { cursor: pointer; font-weight: 600; font-size: 16px; }
  .faq p { margin: 12px 0 0; color: var(--muted); font-size: 15px; line-height: 1.6; }

  .list-item { display: block; padding: 28px 0; border-bottom: 1px solid var(--line); text-decoration: none; }
  .list-item:hover .list-title { color: var(--accent); }
  .list-meta { font-size: 12.5px; color: var(--muted); margin-bottom: 8px; }
  .list-title { font-size: 21px; font-weight: 700; color: var(--ink); margin-bottom: 6px; letter-spacing: -0.01em; }
  .list-dek { font-size: 15px; color: var(--muted); margin: 0; max-width: 65ch; }

  footer.site { border-top: 1px solid var(--line); padding: 30px 0; font-size: 13px; color: var(--muted); }

  @media (max-width: 600px) {
    header.site nav a { margin-left: 14px; }
    main { padding: 36px 0 56px; }
  }
`;

function escAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

function siteChrome() {
  return {
    header: `<header class="site"><div class="wrap-wide">
  <a href="/blog" class="site-name">${escAttr(SITE_NAME)}</a>
  <nav><a href="/blog">Blog</a></nav>
</div></header>`,
    footer: `<footer class="site"><div class="wrap-wide">Powered by the <a href="https://github.com/anqoros/ranqr-connector" target="_blank" rel="noopener">Ranqr connector</a>.</div></footer>`,
  };
}

function pageShell({ title, metaDescription, canonicalUrl, bodyHtml, noindex = false, schemaGraph = [] }) {
  const chrome = siteChrome();
  // Escape '<' so a literal "</script>" inside any field feeding this graph
  // (FAQ text, article title/description) can't close this tag early.
  // JSON.stringify guarantees valid JSON syntax, not valid HTML syntax --
  // the HTML parser reads "</script>" as the tag's end regardless of JSON
  // string context. The unicode escape for '<' is valid JSON and round-trips.
  const schema =
    schemaGraph.length
      ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': schemaGraph }).replace(/</g, '\\u003c')}</script>`
      : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escAttr(title)}</title>
<meta name="description" content="${escAttr(metaDescription)}" />
<link rel="canonical" href="${escAttr(canonicalUrl)}" />
${noindex ? '<meta name="robots" content="noindex, nofollow" />' : ''}
<meta property="og:title" content="${escAttr(title)}" />
<meta property="og:description" content="${escAttr(metaDescription)}" />
${schema}
<style>${CSS_BLOCK}</style>
</head>
<body>
${chrome.header}
<main>${bodyHtml}</main>
${chrome.footer}
</body>
</html>`;
}

module.exports = { CSS_BLOCK, escAttr, pageShell, SITE_NAME, SITE_URL };
