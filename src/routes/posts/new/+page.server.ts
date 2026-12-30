import { fail, redirect } from "@sveltejs/kit";
import { createDraft } from "#lib/server/db";
import type { Actions } from "./$types";

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const titleValue = data.get("title");
    const title = typeof titleValue === "string" ? titleValue.trim() : "";

    if (!title) {
      return fail(400, {
        title,
        error: "Title is required.",
      });
    }

    let postId: number;
    try {
      postId = createDraft(title);
    } catch {
      return fail(500, {
        title,
        error: "Could not create draft. Please try again.",
      });
    }

    redirect(303, `/posts/${postId}`);
  },
} satisfies Actions;
