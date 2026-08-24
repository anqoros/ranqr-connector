// Vercel Blob as the entire data layer: no database, no GitHub token. Every
// post lives in one JSON array stored at a fixed pathname ("posts.json"),
// read-modify-written on each publish. Fine at blog scale (dozens to a few
// hundred posts); this is not built for a high-write-volume workload.
//
// Blob defaults to content-addressed, randomly-suffixed filenames, which
// would make "the current post list" a moving target. addRandomSuffix:false
// plus allowOverwrite:true (required as of @vercel/blob v2, which refuses to
// overwrite by default) keeps posts.json at one stable pathname.

const { put, list } = require('@vercel/blob');

const POSTS_PATHNAME = 'posts.json';

async function readPosts() {
  const { blobs } = await list({ prefix: POSTS_PATHNAME, limit: 1 });
  const entry = blobs.find((b) => b.pathname === POSTS_PATHNAME);
  if (!entry) return [];
  const res = await fetch(entry.url);
  if (!res.ok) throw new Error(`Failed to read ${POSTS_PATHNAME} from Blob (${res.status})`);
  return res.json();
}

async function writePosts(posts) {
  await put(POSTS_PATHNAME, JSON.stringify(posts, null, 2), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

module.exports = { readPosts, writePosts };
