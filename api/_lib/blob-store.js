// Vercel Blob as the entire data layer: no database, no GitHub token. Every
// post lives in one JSON array stored at a fixed pathname ("posts.json"),
// read-modify-written on each publish. Fine at blog scale (dozens to a few
// hundred posts); this is not built for a high-write-volume workload.
//
// Blob defaults to content-addressed, randomly-suffixed filenames, which
// would make "the current post list" a moving target. addRandomSuffix:false
// plus allowOverwrite:true (required as of @vercel/blob v2, which refuses to
// overwrite by default) keeps posts.json at one stable pathname.

const { put, get } = require('@vercel/blob');

const POSTS_PATHNAME = 'posts.json';
const PAGE_CACHE_MS = 60 * 1000;

let pageCache = null; // { posts, at }

// Always the latest list, straight from storage. Publishing must use this:
// the CDN copy can be a minute old, and writing back an old list would erase
// the article published just before.
// ponytail: two publishes at the same instant can still lose one; use put()'s
// ifMatch if Ranqr ever publishes to one site in parallel.
async function readPosts() {
  const found = await get(POSTS_PATHNAME, { access: 'public', useCache: false });
  if (!found) return [];
  return new Response(found.stream).json();
}

// For visitor pages. A flood of visits reads storage once a minute per running
// instance, not once per visit, so it cannot run up the site owner's usage.
async function readPostsForPages() {
  if (!pageCache || Date.now() - pageCache.at > PAGE_CACHE_MS) {
    pageCache = { posts: await readPosts(), at: Date.now() };
  }
  return pageCache.posts;
}

async function writePosts(posts) {
  await put(POSTS_PATHNAME, JSON.stringify(posts, null, 2), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
  pageCache = { posts, at: Date.now() };
}

module.exports = { readPosts, readPostsForPages, writePosts };
