const { readPosts } = require('./_lib/blob-store');
const { renderIndexPage } = require('./_lib/blog-builder');

module.exports = async (req, res) => {
  try {
    const posts = await readPosts();
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(renderIndexPage(posts));
  } catch (err) {
    console.error('blog-index error:', err.message);
    return res.status(500).send('Error loading blog.');
  }
};
