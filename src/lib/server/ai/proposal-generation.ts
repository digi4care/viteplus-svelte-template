import { resolveEffectiveAiSettings } from "#lib/server/effective-ai-settings";
import type { PassageRange } from "#lib/components/editor/passage-scope";
import { ProposalService, ProposalServiceError } from "./proposal-service";
import { createAcpProposalWriter } from "./proposal-writer";

type GenerateProposalForPostInput = {
  version: number;
  instruction: string;
  selectedBlockIds?: string[];
  scope?: PassageRange[];
};

export async function generateProposalForPost(postId: number, input: GenerateProposalForPostInput) {
  const effective = resolveEffectiveAiSettings(postId);
  if (!effective.route) {
    throw new ProposalServiceError(503, "No AI route configured");
  }
  const service = new ProposalService({
    writer: createAcpProposalWriter({
      command: effective.route.command,
      args: effective.route.args,
      env: effective.route.env,
    }),
  });
  return service.generateProposal({
    postId,
    version: input.version,
    instruction: input.instruction,
    ...(input.scope ? { scope: input.scope } : { selectedBlockIds: input.selectedBlockIds ?? [] }),
    guidance: { tone: effective.tone, guidelines: effective.guidelines },
    model: effective.model,
    thinking: effective.thinking,
    mode: effective.mode,
  });
}
