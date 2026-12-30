import { assert } from "assertcheck";
import {
  getPostDocument,
  postBlockText,
  listAiClients,
  listAiRoutes,
  listPosts,
} from "#lib/server/db";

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

  const totalWords = posts.reduce((total, post) => total + post.wordCount, 0);
  const draftsInProgress = posts.filter((post) => post.status === "Draft").length;
  const readyCount = posts.filter((post) => post.status === "Ready").length;
  posts.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const activeConfigurations =
    listAiClients().filter((client) => client.active).length +
    listAiRoutes().filter((route) => route.active).length;
  return { posts, totalWords, activeConfigurations, draftsInProgress, readyCount };
}
