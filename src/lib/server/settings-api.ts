import { error } from "@sveltejs/kit";
import { InvalidSettingsInput } from "#lib/server/ai-settings-validation";
import { RouteLifecycleError } from "#lib/server/route-lifecycle-server";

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

export function rejectLifecycleErrors<T extends Response>(action: () => T): T {
  try {
    return action();
  } catch (cause) {
    if (cause instanceof RouteLifecycleError) error(cause.status, cause.message);
    throw cause;
  }
}
