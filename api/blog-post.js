const { readPostsForPages } = require('./_lib/blob-store');
const { renderPostPage } = require('./_lib/blog-builder');
const { sendHtml, isPreviewAllowed } = require('./_lib/http');

const MISS_RETRY_MS = 5 * 1000;

module.exports = async (req, res) => {
  try {
    const { slug, preview } = req.query;
    const find = (posts) => posts.find((p) => p.slug === slug);
    // Not found may mean "published seconds ago elsewhere": look again, but at
    // most once every 5 seconds so made-up addresses cannot flood storage.
    // A valid preview code proves the owner made the link, so that one reads now.
    const hasPreviewCode = isPreviewAllowed(slug, preview);
    const post =
      find(await readPostsForPages()) || find(await readPostsForPages(hasPreviewCode ? -1 : MISS_RETRY_MS));
    const isDraft = Boolean(post) && post.status === 'draft';

    if (!post || (isDraft && !hasPreviewCode)) {
      return sendHtml(res, 404, '<h1>Not found</h1>', 'no-store');
    }
    return sendHtml(res, 200, renderPostPage(post), isDraft ? 'private, no-store' : undefined);
  } catch (err) {
    console.error('blog-post error:', err.message);
    return sendHtml(res, 500, 'Error loading post.', 'no-store');
  }
};
