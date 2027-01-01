import { getGlobalAiSettings, listAiClients, listAiRoutes, listPostRouteIds } from "#lib/server/db";
import {
  canDeactivateClient,
  canDeactivateRoute,
  canMakeDefault,
  type LifecycleSnapshot,
} from "./route-lifecycle";

export class RouteLifecycleError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function loadLifecycleSnapshot(): LifecycleSnapshot {
  return {
    clients: listAiClients(),
    routes: listAiRoutes(),
    postRouteIds: listPostRouteIds(),
    globalRouteId: getGlobalAiSettings().routeId,
  };
}

export function assertRouteSaveAllowed(
  snapshot: LifecycleSnapshot,
  input: { id: string | null; clientId: string; active: boolean; isDefault: boolean },
): void {
  if (input.isDefault) {
    const client = snapshot.clients.find((candidate) => candidate.id === input.clientId);
    const allowed = input.id
      ? canMakeDefault(snapshot, input.id)
      : input.active && client?.active === true;
    if (!allowed) {
      throw new RouteLifecycleError(
        400,
        "Only an active route on an active client can be made the default.",
      );
    }
  }
  const clientActive =
    snapshot.clients.find((candidate) => candidate.id === input.clientId)?.active ?? false;
  if (input.id && (!input.active || !clientActive) && !canDeactivateRoute(snapshot, input.id)) {
    throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
  }
}

export function assertRouteRemovalAllowed(snapshot: LifecycleSnapshot, routeId: string): void {
  if (!canDeactivateRoute(snapshot, routeId)) {
    throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
  }
}

export function assertClientSaveAllowed(
  snapshot: LifecycleSnapshot,
  input: { id: string | null; active: boolean },
): void {
  if (input.id && !input.active && !canDeactivateClient(snapshot, input.id)) {
    throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
  }
}

export function assertClientRemovalAllowed(snapshot: LifecycleSnapshot, clientId: string): void {
  if (!canDeactivateClient(snapshot, clientId)) {
    throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
  }
}
