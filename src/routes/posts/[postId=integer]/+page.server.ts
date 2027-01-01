import { error } from "@sveltejs/kit";
import {
  getGlobalAiSettings,
  getPostAiSettings,
  getPostById,
  getPostDocument,
  listAiRoutes,
  listPostNotes,
} from "#lib/server/db";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ params }) => {
  const post = getPostById(params.postId);

  if (!post) {
    error(404, "Post not found");
  }

  const postDocument = getPostDocument(params.postId);
  if (!postDocument) {
    error(500, "Post document not found");
  }

  return {
    post,
    postDocument,
    notes: listPostNotes(params.postId),
    aiSettings: getPostAiSettings(params.postId),
    globalAiSettings: getGlobalAiSettings(),
    aiRoutes: listAiRoutes(),
  };
};
