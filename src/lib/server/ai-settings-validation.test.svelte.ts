import { test, expect } from "vite-plus/test";
import {
  InvalidSettingsInput,
  validateClientInput,
  validatePostSettings,
  validateRouteInput,
} from "#lib/server/ai-settings-validation";

test("clients require identity fields and routes require typed launch fields", () => {
  expect(() => validateClientInput({ name: "Peer" })).toThrow(InvalidSettingsInput);
  expect(validateClientInput({ name: "Peer", note: "", active: true })).toEqual({
    name: "Peer",
    note: "",
    active: true,
  });
  expect(() =>
    validateRouteInput({
      clientId: "client-id",
      name: "Route",
      command: "route",
      args: [],
      model: "model",
      capability: "",
      active: true,
      isDefault: true,
      env: { KEY: false },
    }),
  ).toThrow(InvalidSettingsInput);
});

test("article settings reject non-boolean override and accept explicit empty settings", () => {
  expect(() =>
    validatePostSettings({
      override: "false",
      routeId: null,
      model: "",
      thinking: "",
      mode: "",
      toneOverride: "false",
      tone: "",
      guidelines: "",
    }),
  ).toThrow(InvalidSettingsInput);
  expect(
    validatePostSettings({
      override: false,
      routeId: null,
      model: "",
      thinking: "",
      mode: "",
      toneOverride: false,
      tone: "",
      guidelines: "",
    }),
  ).toEqual({
    override: false,
    routeId: null,
    model: "",
    thinking: "",
    mode: "",
    toneOverride: false,
    tone: "",
    guidelines: "",
  });
});
