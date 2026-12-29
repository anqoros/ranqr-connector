// Replaces em dashes with commas. Ranqr already does this; the endpoint repeats
// it because it should not have to trust what it is sent.

const EM_DASH = '—';

function stripEmDashes(text) {
  if (typeof text !== 'string') return text;
  let out = text.split(EM_DASH).join(', ');
  out = out.replace(/,\s*,/g, ',');
  out = out.replace(/\s+,/g, ',');
  out = out.replace(/[ \t]{2,}/g, ' ');
  out = out.replace(/,\s*([.!?])/g, '$1');
  return out.trim();
}

function sanitizeArticle(article) {
  return {
    ...article,
    title: stripEmDashes(article.title),
    meta_description: stripEmDashes(article.meta_description),
    body_markdown: stripEmDashes(article.body_markdown),
    faq_items: (article.faq_items || []).map((f) => ({
      question: stripEmDashes(f.question),
      answer: stripEmDashes(f.answer),
    })),
  };
}

module.exports = { stripEmDashes, sanitizeArticle };
