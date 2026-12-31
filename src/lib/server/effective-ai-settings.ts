import { assert } from "assertcheck";
import {
  getGlobalAiSettings,
  getPostAiSettings,
  listAiRoutes,
  type AiRoute,
  type GlobalAiSettings,
  type PostAiSettings,
} from "#lib/server/db";

export type EffectiveRouteSource = "override" | "global" | "default" | "first-active" | "none";

export type EffectiveAiSettings = {
  route: AiRoute | null;
  routeSource: EffectiveRouteSource;
  tone: string;
  guidelines: string;
  toneOverride: boolean;
};

export type EffectiveAiSettingsDeps = {
  getPostAiSettings: (postId: number) => PostAiSettings;
  getGlobalAiSettings: () => GlobalAiSettings;
  listAiRoutes: () => AiRoute[];
};

function activeRouteById(routes: AiRoute[], id: string | null): AiRoute | undefined {
  if (!id) return undefined;
  const route = routes.find((candidate) => candidate.id === id);
  return route?.active ? route : undefined;
}

export function resolveEffectiveAiSettings(
  postId: number,
  deps: EffectiveAiSettingsDeps = {
    getPostAiSettings,
    getGlobalAiSettings,
    listAiRoutes,
  },
): EffectiveAiSettings {
  assert.integer(postId, "Post id must be an integer");
  assert.greaterOrEqual(postId, 1, "Post id must be positive");
  const post = deps.getPostAiSettings(postId);
  const global = deps.getGlobalAiSettings();
  const routes = deps.listAiRoutes();
  assert.array(routes, "AI routes must be an array");

  const overrideRoute = post.override ? activeRouteById(routes, post.routeId) : undefined;
  const globalRoute = activeRouteById(routes, global.routeId);
  const defaultRoute = routes.find((candidate) => candidate.isDefault && candidate.active);
  const firstActive = routes.find((candidate) => candidate.active);

  const route = overrideRoute ?? globalRoute ?? defaultRoute ?? firstActive ?? null;
  const routeSource: EffectiveRouteSource = overrideRoute
    ? "override"
    : globalRoute
      ? "global"
      : defaultRoute
        ? "default"
        : firstActive
          ? "first-active"
          : "none";

  return {
    route,
    routeSource,
    tone: post.toneOverride ? post.tone : global.tone,
    guidelines: post.toneOverride ? post.guidelines : global.guidelines,
    toneOverride: post.toneOverride,
  };
}
