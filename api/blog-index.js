const { readPostsForPages } = require('./_lib/blob-store');
const { renderIndexPage } = require('./_lib/blog-builder');
const { sendHtml } = require('./_lib/http');

module.exports = async (req, res) => {
  try {
    return sendHtml(res, 200, renderIndexPage(await readPostsForPages()));
  } catch (err) {
    console.error('blog-index error:', err.message);
    return sendHtml(res, 500, 'Error loading blog.', 'no-store');
  }
};
