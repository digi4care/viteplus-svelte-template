import { error, json } from "@sveltejs/kit";
import { ProposalServiceError } from "#lib/server/ai/proposal-service";
import { generateProposalForPost } from "#lib/server/ai/proposal-generation";
import type { RequestHandler } from "./$types";

type ProposalRequestBody = {
  version?: unknown;
  instruction?: unknown;
  selectedBlockIds?: unknown;
  scope?: unknown;
};

export const POST: RequestHandler = async ({ params, request }) => {
  const postId = Number(params.postId);
  if (!Number.isSafeInteger(postId) || postId < 1) {
    error(400, "Invalid post id");
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    error(400, "Invalid JSON body");
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    error(400, "Invalid request body");
  }

  const body = payload as ProposalRequestBody;

  try {
    const result = await generateProposalForPost(postId, {
      version: body.version as number,
      instruction: body.instruction as string,
      ...(Array.isArray(body.scope)
        ? {
            scope:
              body.scope as unknown as import("#lib/components/editor/passage-scope").PassageRange[],
          }
        : { selectedBlockIds: body.selectedBlockIds as string[] }),
    });

    return json(result);
  } catch (cause) {
    if (cause instanceof ProposalServiceError) {
      error(cause.status, cause.message);
    }
    // Unexpected failures may embed raw process/provider diagnostics; return a
    // stable generic message instead of leaking them to the client.
    error(502, "Proposal generation failed");
  }
};
