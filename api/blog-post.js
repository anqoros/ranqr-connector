const { readPosts } = require('./_lib/blob-store');
const { renderPostPage } = require('./_lib/blog-builder');

module.exports = async (req, res) => {
  try {
    const slug = req.query.slug;
    const posts = await readPosts();
    const post = posts.find((p) => p.slug === slug);

    if (!post) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(404).send('<h1>Not found</h1>');
    }
    if (post.status === 'draft' && req.query.preview !== '1') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(404).send('<h1>Not found</h1>');
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(renderPostPage(post));
  } catch (err) {
    console.error('blog-post error:', err.message);
    return res.status(500).send('Error loading post.');
  }
};
