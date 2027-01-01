import { n as z, t as K } from "./dist.js";
// src/lib/server/ai-settings-validation.ts
var InvalidSettingsInput = class extends Error {
	constructor(message) {
		super(message);
		this.name = "InvalidSettingsInput";
	}
};
function objectInput(value, label) {
	try {
		K.object(value, `${label} must be an object`);
		return Object.fromEntries(Object.entries(value));
	} catch (error) {
		if (error instanceof z) throw new InvalidSettingsInput(error.message);
		throw error;
	}
}
function stringInput(value, label, allowEmpty = false) {
	try {
		K.string(value, `${label} must be a string`);
		if (!allowEmpty) K.notEmpty(value.trim(), `${label} must not be empty`);
		return value;
	} catch (error) {
		if (error instanceof z) throw new InvalidSettingsInput(error.message);
		throw error;
	}
}
function booleanInput(value, label) {
	try {
		K.boolean(value, `${label} must be a boolean`);
		return value;
	} catch (error) {
		if (error instanceof z) throw new InvalidSettingsInput(error.message);
		throw error;
	}
}
function argsInput(value, label) {
	try {
		K.array(value, `${label} must be an array`);
		K.all(value, (item) => typeof item === "string", `${label} must contain only strings`);
		return value;
	} catch (error) {
		if (error instanceof z) throw new InvalidSettingsInput(error.message);
		throw error;
	}
}
function envInput(value, label) {
	const env = objectInput(value, label);
	const entries = Object.entries(env);
	try {
		K.all(entries, (entry) => typeof entry[1] === "string", `${label} values must be strings`);
	} catch (error) {
		if (error instanceof z) throw new InvalidSettingsInput(error.message);
		throw error;
	}
	return Object.fromEntries(entries);
}
function validateClientInput(value) {
	const input = objectInput(value, "Client");
	return {
		name: stringInput(input.name, "Client name"),
		note: stringInput(input.note, "Client note", true),
		active: booleanInput(input.active, "Client active flag")
	};
}
function validateRouteInput(value) {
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
		env: envInput(input.env, "Route environment")
	};
}
function nullableId(value, label) {
	if (value === null) return null;
	return stringInput(value, label);
}
function validateGlobalSettings(value) {
	const input = objectInput(value, "Global AI settings");
	return {
		tone: stringInput(input.tone, "Tone", true),
		guidelines: stringInput(input.guidelines, "Guidelines", true),
		routeId: nullableId(input.routeId, "Route"),
		model: stringInput(input.model, "Model", true),
		thinking: stringInput(input.thinking, "Thinking", true),
		mode: stringInput(input.mode, "Mode", true)
	};
}
function validatePostSettings(value) {
	const input = objectInput(value, "Article AI settings");
	return {
		override: booleanInput(input.override, "Override flag"),
		routeId: nullableId(input.routeId, "Route"),
		model: stringInput(input.model, "Model", true),
		thinking: stringInput(input.thinking, "Thinking", true),
		mode: stringInput(input.mode, "Mode", true),
		toneOverride: booleanInput(input.toneOverride, "Tone override flag"),
		tone: stringInput(input.tone, "Tone", true),
		guidelines: stringInput(input.guidelines, "Guidelines", true)
	};
}
function validateResourceId(value, label) {
	return stringInput(value, label);
}
export { validateResourceId as a, validatePostSettings as i, validateClientInput as n, validateRouteInput as o, validateGlobalSettings as r, InvalidSettingsInput as t };

//# sourceMappingURL=ai-settings-validation.js.map