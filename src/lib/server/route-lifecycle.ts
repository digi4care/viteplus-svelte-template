import { assert } from "assertcheck";
import type { AiClient, AiRoute } from "#lib/server/db";

export type LifecycleSnapshot = {
  clients: AiClient[];
  routes: AiRoute[];
  postRouteIds: (string | null)[];
  globalRouteId: string | null;
};

export type RemovalImpact = {
  routeIds: string[];
  articleIds: number[];
  globalRoute: boolean;
};

function isEffectivelyActive(snapshot: LifecycleSnapshot, route: AiRoute): boolean {
  const client = snapshot.clients.find((candidate) => candidate.id === route.clientId);
  return route.active && (client?.active ?? false);
}

function effectivelyActiveCount(
  snapshot: LifecycleSnapshot,
  excludedRouteIds: ReadonlySet<string>,
): number {
  return snapshot.routes.filter(
    (route) => !excludedRouteIds.has(route.id) && isEffectivelyActive(snapshot, route),
  ).length;
}

export function canDeactivateRoute(snapshot: LifecycleSnapshot, routeId: string): boolean {
  assert.notEmpty(routeId, "Route id must not be empty");
  return effectivelyActiveCount(snapshot, new Set([routeId])) >= 1;
}

export function canDeactivateClient(snapshot: LifecycleSnapshot, clientId: string): boolean {
  assert.notEmpty(clientId, "Client id must not be empty");
  const excluded = new Set(
    snapshot.routes.filter((route) => route.clientId === clientId).map((route) => route.id),
  );
  return effectivelyActiveCount(snapshot, excluded) >= 1;
}

export function canMakeDefault(snapshot: LifecycleSnapshot, routeId: string): boolean {
  assert.notEmpty(routeId, "Route id must not be empty");
  const route = snapshot.routes.find((candidate) => candidate.id === routeId);
  return route !== undefined && isEffectivelyActive(snapshot, route);
}

export function computeRouteImpact(snapshot: LifecycleSnapshot, routeId: string): RemovalImpact {
  assert.notEmpty(routeId, "Route id must not be empty");
  const exists = snapshot.routes.some((route) => route.id === routeId);
  if (!exists) return { routeIds: [], articleIds: [], globalRoute: false };
  return {
    routeIds: [routeId],
    articleIds: snapshot.postRouteIds.flatMap((id, index) => (id === routeId ? [index] : [])),
    globalRoute: snapshot.globalRouteId === routeId,
  };
}

export function computeClientImpact(snapshot: LifecycleSnapshot, clientId: string): RemovalImpact {
  assert.notEmpty(clientId, "Client id must not be empty");
  const routeIds = snapshot.routes
    .filter((route) => route.clientId === clientId)
    .map((route) => route.id);
  if (routeIds.length === 0) return { routeIds: [], articleIds: [], globalRoute: false };
  const routeSet = new Set(routeIds);
  return {
    routeIds,
    articleIds: snapshot.postRouteIds.flatMap((id, index) =>
      id !== null && routeSet.has(id) ? [index] : [],
    ),
    globalRoute: snapshot.globalRouteId !== null && routeSet.has(snapshot.globalRouteId),
  };
}
