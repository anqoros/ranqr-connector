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

let pageCache = null; // { posts: Promise, at }

// Always the latest list, straight from storage. Publishing must use this:
// the CDN copy can be a minute old, and writing back an old list would erase
// the article published just before. The library honours useCache:false for
// PRIVATE storage only, which also keeps drafts out of a public file.
// ponytail: two publishes at the same instant can still lose one; use put()'s
// ifMatch if Ranqr ever publishes to one site in parallel.
async function readPosts() {
  const found = await get(POSTS_PATHNAME, { access: 'private', useCache: false });
  if (!found) return [];
  return new Response(found.stream).json();
}

// For visitor pages. The pending read is shared, so a flood of visits costs
// one storage read per maxAgeMs per running instance, not one per visit.
function readPostsForPages(maxAgeMs = PAGE_CACHE_MS) {
  if (!pageCache || Date.now() - pageCache.at > maxAgeMs) {
    const entry = { posts: readPosts(), at: Date.now() };
    entry.posts.catch(() => {
      if (pageCache === entry) pageCache = null;
    });
    pageCache = entry;
  }
  return pageCache.posts;
}

async function writePosts(posts) {
  await put(POSTS_PATHNAME, JSON.stringify(posts, null, 2), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
  pageCache = { posts: Promise.resolve(posts), at: Date.now() };
}

module.exports = { readPosts, readPostsForPages, writePosts };
