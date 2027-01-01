import { t as K } from "./dist.js";
// src/lib/server/acp-env.ts
var BASE_ENV_ALLOWLIST = /* @__PURE__ */ new Set([
	"PATH",
	"HOME",
	"USER",
	"LOGNAME",
	"SHELL",
	"LANG",
	"LC_ALL",
	"LC_CTYPE",
	"TERM",
	"TMPDIR",
	"XDG_DATA_HOME",
	"XDG_CONFIG_HOME",
	"XDG_CACHE_HOME",
	"XDG_RUNTIME_DIR",
	"SYSTEMROOT",
	"WINDIR"
]);
var DENIED_ROUTE_ENV_KEYS = /* @__PURE__ */ new Set([
	"PATH",
	"HOME",
	"USER",
	"LOGNAME",
	"SHELL",
	"IFS",
	"ENV",
	"BASH_ENV",
	"CDPATH",
	"PWD",
	"OLDPWD",
	"SHLVL",
	"_",
	"LD_PRELOAD",
	"LD_LIBRARY_PATH",
	"LD_AUDIT",
	"LD_DEBUG",
	"DYLD_INSERT_LIBRARIES",
	"DYLD_LIBRARY_PATH",
	"NODE_OPTIONS",
	"NODE_PATH",
	"PYTHONPATH",
	"RUBYLIB",
	"PERL5LIB"
]);
var ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/u;
function buildAcpEnv(baseEnv, routeEnv) {
	if (typeof baseEnv !== "object" || baseEnv === null || Array.isArray(baseEnv)) throw new Error("Base environment must be an object");
	K.object(routeEnv, "Route environment must be an object");
	const env = {};
	for (const key of BASE_ENV_ALLOWLIST) {
		const value = baseEnv[key];
		if (typeof value === "string" && value.length > 0) env[key] = value;
	}
	for (const [key, value] of Object.entries(routeEnv)) {
		if (!ENV_KEY.test(key) || DENIED_ROUTE_ENV_KEYS.has(key)) continue;
		if (typeof value !== "string") continue;
		env[key] = value;
	}
	return env;
}
var OMP_SAFETY_FLAGS = [
	"--no-tools",
	"--no-extensions",
	"--no-hooks",
	"--no-skills",
	"--no-lsp",
	"--no-pty"
];
function ensureOmpSafetyArgs(command, args) {
	K.notEmpty(command, "ACP command must not be empty");
	K.array(args, "ACP args must be an array");
	if ((command.split(/[\\/]/u).at(-1) ?? "") !== "omp") return [...args];
	const result = [...args];
	const missing = OMP_SAFETY_FLAGS.filter((flag) => !result.includes(flag));
	const acpIndex = result.indexOf("acp");
	if (acpIndex === -1) result.push(...missing, "acp");
	else result.splice(acpIndex, 0, ...missing);
	return result;
}
export { ensureOmpSafetyArgs as n, buildAcpEnv as t };

//# sourceMappingURL=acp-env.js.map