import { describe, expect, it } from "vitest";
import {
  canDeactivateClient,
  canDeactivateRoute,
  canMakeDefault,
  computeClientImpact,
  computeRouteImpact,
  type LifecycleSnapshot,
} from "./route-lifecycle";
import type { AiClient, AiRoute } from "#lib/server/db";

function client(id: string, overrides: Partial<AiClient> = {}): AiClient {
  return { id, name: `Client ${id}`, note: "", active: true, ...overrides };
}

function route(id: string, overrides: Partial<AiRoute> = {}): AiRoute {
  return {
    id,
    clientId: "c1",
    name: `Route ${id}`,
    command: `peer-${id}`,
    args: [],
    model: "",
    capability: "",
    active: true,
    isDefault: false,
    env: {},
    ...overrides,
  };
}

const snapshot: LifecycleSnapshot = {
  clients: [client("c1"), client("c2")],
  routes: [route("r1", { isDefault: true }), route("r2", { clientId: "c2" })],
  postRouteIds: ["r1", null, "r2", "r1"],
  globalRouteId: "r1",
};

describe("route lifecycle invariant", () => {
  it("counts only routes whose client is also active", () => {
    expect(canDeactivateRoute(snapshot, "r2")).toBe(true);
    const inactiveClient: LifecycleSnapshot = {
      ...snapshot,
      clients: [client("c1"), client("c2", { active: false })],
    };
    // r2 is already ineffective through its client, so deactivating it
    // removes nothing from the effective set.
    expect(canDeactivateRoute(inactiveClient, "r2")).toBe(true);
  });

  it("refuses to remove or deactivate the last effectively active route", () => {
    const only: LifecycleSnapshot = {
      clients: [client("c1")],
      routes: [route("r1")],
      postRouteIds: [],
      globalRouteId: null,
    };
    expect(canDeactivateRoute(only, "r1")).toBe(false);
    expect(canDeactivateClient(only, "c1")).toBe(false);
    expect(canDeactivateRoute(snapshot, "r1")).toBe(true);
  });

  it("refuses to deactivate a client whose routes are the last active ones", () => {
    expect(canDeactivateClient(snapshot, "c1")).toBe(true);
    const onlyClient: LifecycleSnapshot = {
      clients: [client("c1"), client("c2", { active: false })],
      routes: [route("r1"), route("r2", { clientId: "c2" })],
      postRouteIds: [],
      globalRouteId: null,
    };
    expect(canDeactivateClient(onlyClient, "c1")).toBe(false);
  });

  it("blocks making the default on an inactive route or inactive client", () => {
    expect(canMakeDefault(snapshot, "r1")).toBe(true);
    expect(
      canMakeDefault(
        { ...snapshot, routes: [route("r1", { active: false }), route("r2", { clientId: "c2" })] },
        "r1",
      ),
    ).toBe(false);
    expect(
      canMakeDefault(
        { ...snapshot, clients: [client("c1", { active: false }), client("c2")] },
        "r1",
      ),
    ).toBe(false);
  });
});

describe("removal impact", () => {
  it("reports articles and global settings remapped by a route removal", () => {
    expect(computeRouteImpact(snapshot, "r1")).toEqual({
      routeIds: ["r1"],
      articleIds: [0, 3],
      globalRoute: true,
    });
    expect(computeRouteImpact(snapshot, "r2")).toEqual({
      routeIds: ["r2"],
      articleIds: [2],
      globalRoute: false,
    });
  });

  it("reports every route of a client plus their remapped articles", () => {
    expect(computeClientImpact(snapshot, "c1")).toEqual({
      routeIds: ["r1"],
      articleIds: [0, 3],
      globalRoute: true,
    });
    expect(computeClientImpact(snapshot, "c2")).toEqual({
      routeIds: ["r2"],
      articleIds: [2],
      globalRoute: false,
    });
  });

  it("reports no impact for unknown targets", () => {
    expect(computeRouteImpact(snapshot, "missing")).toEqual({
      routeIds: [],
      articleIds: [],
      globalRoute: false,
    });
  });
});
