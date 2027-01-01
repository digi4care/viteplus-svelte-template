import { AssertionError, assert } from "assertcheck";
import type { AiClient, AiRoute, GlobalAiSettings, PostAiSettings } from "#lib/server/db";

export class InvalidSettingsInput extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidSettingsInput";
  }
}

function objectInput(value: unknown, label: string): Record<string, unknown> {
  try {
    assert.object(value, `${label} must be an object`);
    return Object.fromEntries(Object.entries(value));
  } catch (error) {
    if (error instanceof AssertionError) throw new InvalidSettingsInput(error.message);
    throw error;
  }
}

function stringInput(value: unknown, label: string, allowEmpty = false): string {
  try {
    assert.string(value, `${label} must be a string`);
    if (!allowEmpty) assert.notEmpty(value.trim(), `${label} must not be empty`);
    return value;
  } catch (error) {
    if (error instanceof AssertionError) throw new InvalidSettingsInput(error.message);
    throw error;
  }
}

function booleanInput(value: unknown, label: string): boolean {
  try {
    assert.boolean(value, `${label} must be a boolean`);
    return value;
  } catch (error) {
    if (error instanceof AssertionError) throw new InvalidSettingsInput(error.message);
    throw error;
  }
}

function argsInput(value: unknown, label: string): string[] {
  try {
    assert.array(value, `${label} must be an array`);
    assert.all(value, (item) => typeof item === "string", `${label} must contain only strings`);
    return value;
  } catch (error) {
    if (error instanceof AssertionError) throw new InvalidSettingsInput(error.message);
    throw error;
  }
}

function envInput(value: unknown, label: string): Record<string, string> {
  const env = objectInput(value, label);
  const entries = Object.entries(env);
  try {
    assert.all(
      entries,
      (entry): entry is [string, string] => typeof entry[1] === "string",
      `${label} values must be strings`,
    );
  } catch (error) {
    if (error instanceof AssertionError) throw new InvalidSettingsInput(error.message);
    throw error;
  }
  return Object.fromEntries(entries);
}

export function validateClientInput(value: unknown): Omit<AiClient, "id"> {
  const input = objectInput(value, "Client");
  return {
    name: stringInput(input.name, "Client name"),
    note: stringInput(input.note, "Client note", true),
    active: booleanInput(input.active, "Client active flag"),
  };
}

export function validateRouteInput(value: unknown): Omit<AiRoute, "id"> {
  const input = objectInput(value, "Route");
  return {
    clientId: stringInput(input.clientId, "Route client"),
    name: stringInput(input.name, "Route name"),
    command: stringInput(input.command, "Route command"),
    args: argsInput(input.args, "Route args"),
    model: stringInput(input.model, "Route model"),
    capability: stringInput(input.capability, "Route capability", true),
    active: booleanInput(input.active, "Route active flag"),
    isDefault: booleanInput(input.isDefault, "Route default flag"),
    env: envInput(input.env, "Route environment"),
  };
}

function nullableId(value: unknown, label: string): string | null {
  if (value === null) return null;
  return stringInput(value, label);
}

export function validateGlobalSettings(value: unknown): GlobalAiSettings {
  const input = objectInput(value, "Global AI settings");
  return {
    tone: stringInput(input.tone, "Tone", true),
    guidelines: stringInput(input.guidelines, "Guidelines", true),
    routeId: nullableId(input.routeId, "Route"),
    model: stringInput(input.model, "Model", true),
    thinking: stringInput(input.thinking, "Thinking", true),
    mode: stringInput(input.mode, "Mode", true),
  };
}

export function validatePostSettings(value: unknown): PostAiSettings {
  const input = objectInput(value, "Article AI settings");
  return {
    override: booleanInput(input.override, "Override flag"),
    routeId: nullableId(input.routeId, "Route"),
    model: stringInput(input.model, "Model", true),
    thinking: stringInput(input.thinking, "Thinking", true),
    mode: stringInput(input.mode, "Mode", true),
    toneOverride: booleanInput(input.toneOverride, "Tone override flag"),
    tone: stringInput(input.tone, "Tone", true),
    guidelines: stringInput(input.guidelines, "Guidelines", true),
  };
}

export function validateResourceId(value: unknown, label: string): string {
  return stringInput(value, label);
}
