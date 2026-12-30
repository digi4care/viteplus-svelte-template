import { error } from "@sveltejs/kit";
import { InvalidSettingsInput } from "#lib/server/ai-settings-validation";

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return (await request.json()) as unknown;
  } catch {
    error(400, "Request body must contain valid JSON");
  }
}

export function rejectInvalidSettingsInput<T extends Response>(action: () => T): T {
  try {
    return action();
  } catch (cause) {
    if (cause instanceof InvalidSettingsInput) error(400, cause.message);
    throw cause;
  }
}
