const { readPostsForPages } = require('./_lib/blob-store');
const { renderPostPage } = require('./_lib/blog-builder');
const { sendHtml, isPreviewAllowed } = require('./_lib/http');

module.exports = async (req, res) => {
  try {
    const { slug, preview } = req.query;
    const post = (await readPostsForPages()).find((p) => p.slug === slug);
    const isDraft = Boolean(post) && post.status === 'draft';

    if (!post || (isDraft && !isPreviewAllowed(post.slug, preview))) {
      return sendHtml(res, 404, '<h1>Not found</h1>', 'no-store');
    }
    return sendHtml(res, 200, renderPostPage(post), isDraft ? 'private, no-store' : undefined);
  } catch (err) {
    console.error('blog-post error:', err.message);
    return sendHtml(res, 500, 'Error loading post.', 'no-store');
  }
};
