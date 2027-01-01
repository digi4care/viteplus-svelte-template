import { describe, expect, it } from "vitest";
import { resolveEffectiveAiSettings } from "./effective-ai-settings";
import type { AiRoute, GlobalAiSettings, PostAiSettings } from "#lib/server/db";

function route(id: string, overrides: Partial<AiRoute> = {}): AiRoute {
  return {
    id,
    clientId: "client-1",
    name: `Route ${id}`,
    command: `peer-${id}`,
    args: ["--acp"],
    model: "",
    capability: "",
    active: true,
    isDefault: false,
    env: {},
    ...overrides,
  };
}

const globals: GlobalAiSettings = {
  tone: "global tone",
  guidelines: "global guidelines",
  routeId: "global-route",
  model: "",
  thinking: "",
  mode: "",
};

const noOverride: PostAiSettings = {
  override: false,
  routeId: null,
  model: "",
  thinking: "",
  mode: "",
  toneOverride: false,
  tone: "",
  guidelines: "",
};

describe("resolveEffectiveAiSettings", () => {
  it("uses the global route and global tone without overrides", () => {
    const resolved = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => noOverride,
      getGlobalAiSettings: () => globals,
      listAiRoutes: () => [route("global-route")],
    });
    expect(resolved.route?.id).toBe("global-route");
    expect(resolved.routeSource).toBe("global");
    expect(resolved.tone).toBe("global tone");
    expect(resolved.guidelines).toBe("global guidelines");
  });

  it("prefers the per-article route and tone when overrides are on", () => {
    const resolved = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => ({
        ...noOverride,
        override: true,
        routeId: "article-route",
        toneOverride: true,
        tone: "article tone",
        guidelines: "article guidelines",
      }),
      getGlobalAiSettings: () => globals,
      listAiRoutes: () => [route("global-route"), route("article-route")],
    });
    expect(resolved.route?.id).toBe("article-route");
    expect(resolved.routeSource).toBe("override");
    expect(resolved.tone).toBe("article tone");
    expect(resolved.guidelines).toBe("article guidelines");
  });

  it("falls back to the global route when the override route is inactive or missing", () => {
    const resolved = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => ({ ...noOverride, override: true, routeId: "missing-route" }),
      getGlobalAiSettings: () => globals,
      listAiRoutes: () => [route("global-route")],
    });
    expect(resolved.route?.id).toBe("global-route");
    expect(resolved.routeSource).toBe("global");
  });

  it("falls back to the default route, then the first active route, then none", () => {
    const withDefault = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => noOverride,
      getGlobalAiSettings: () => ({ ...globals, routeId: null }),
      listAiRoutes: () => [route("a"), route("b", { isDefault: true })],
    });
    expect(withDefault.route?.id).toBe("b");
    expect(withDefault.routeSource).toBe("default");

    const firstActive = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => noOverride,
      getGlobalAiSettings: () => ({ ...globals, routeId: null }),
      listAiRoutes: () => [route("inactive", { active: false }), route("c")],
    });
    expect(firstActive.route?.id).toBe("c");
    expect(firstActive.routeSource).toBe("first-active");

    const none = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => noOverride,
      getGlobalAiSettings: () => ({ ...globals, routeId: null }),
      listAiRoutes: () => [route("inactive", { active: false })],
    });
    expect(none.route).toBeNull();
    expect(none.routeSource).toBe("none");
  });

  it("resolves model, thinking and mode from globals, falling back to the route model", () => {
    const resolved = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => noOverride,
      getGlobalAiSettings: () => ({
        ...globals,
        model: "global-model",
        thinking: "high",
        mode: "tighten",
      }),
      listAiRoutes: () => [route("global-route", { model: "route-model" })],
    });
    expect(resolved.model).toBe("global-model");
    expect(resolved.thinking).toBe("high");
    expect(resolved.mode).toBe("tighten");

    const routeModel = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => noOverride,
      getGlobalAiSettings: () => ({ ...globals, routeId: "global-route" }),
      listAiRoutes: () => [route("global-route", { model: "route-model" })],
    });
    expect(routeModel.model).toBe("route-model");
  });

  it("prefers per-article model, thinking and mode when the override is on", () => {
    const resolved = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => ({
        ...noOverride,
        override: true,
        routeId: "article-route",
        model: "article-model",
        thinking: "low",
        mode: "expand",
      }),
      getGlobalAiSettings: () => ({
        ...globals,
        model: "global-model",
        thinking: "high",
        mode: "tighten",
      }),
      listAiRoutes: () => [route("global-route"), route("article-route")],
    });
    expect(resolved.model).toBe("article-model");
    expect(resolved.thinking).toBe("low");
    expect(resolved.mode).toBe("expand");
  });

  it("keeps global tone when only the route override is on", () => {
    const resolved = resolveEffectiveAiSettings(7, {
      getPostAiSettings: () => ({ ...noOverride, override: true, routeId: "article-route" }),
      getGlobalAiSettings: () => globals,
      listAiRoutes: () => [route("global-route"), route("article-route")],
    });
    expect(resolved.route?.id).toBe("article-route");
    expect(resolved.tone).toBe("global tone");
  });
});
