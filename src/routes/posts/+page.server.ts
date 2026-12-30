import { assert } from "assertcheck";
import { getPostDocument, postBlockText, listPosts } from "#lib/server/db";

export function load() {
  const posts = listPosts().map((post) => {
    const saved = getPostDocument(post.id);
    assert.notNil(saved, `Article ${post.id} must have a saved document`);
    const wordCount = saved.document.blocks
      .map(postBlockText)
      .join(" ")
      .trim()
      .split(/\s+/u)
      .filter((word) => word.length > 0).length;
    return { ...post, wordCount };
  });
  return { posts };
}
