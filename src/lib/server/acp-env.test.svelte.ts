import { describe, expect, it } from "vitest";
import { buildAcpEnv, ensureOmpSafetyArgs } from "./acp-env";

describe("buildAcpEnv", () => {
  it("does not inherit unrelated server secrets", () => {
    const env = buildAcpEnv(
      { PATH: "/usr/bin", HOME: "/home/test", OPENAI_API_KEY: "sk-secret" },
      {},
    );
    expect(env).toEqual({ PATH: "/usr/bin", HOME: "/home/test" });
  });

  it("applies route env but drops dangerous keys and malformed names", () => {
    const env = buildAcpEnv(
      { PATH: "/usr/bin", HOME: "/home/test" },
      {
        FAKE_MARKER: "route-env-ok",
        PATH: "/tmp/evil",
        LD_PRELOAD: "/tmp/evil.so",
        NODE_OPTIONS: "--inspect",
        "BAD KEY": "x",
        "1BAD": "x",
      },
    );
    expect(env.FAKE_MARKER).toBe("route-env-ok");
    expect(env.PATH).toBe("/usr/bin");
    expect("LD_PRELOAD" in env).toBe(false);
    expect("NODE_OPTIONS" in env).toBe(false);
    expect("BAD KEY" in env).toBe(false);
    expect("1BAD" in env).toBe(false);
  });
});

describe("ensureOmpSafetyArgs", () => {
  it("adds the tool-free flags for omp even when args are supplied", () => {
    expect(ensureOmpSafetyArgs("omp", ["acp"])).toEqual([
      "--no-tools",
      "--no-extensions",
      "--no-hooks",
      "--no-skills",
      "--no-lsp",
      "--no-pty",
      "acp",
    ]);
  });

  it("preserves a custom omp config and does not duplicate flags", () => {
    expect(
      ensureOmpSafetyArgs("/usr/local/bin/omp", ["--config", "/tmp/c.yml", "--no-tools"]),
    ).toEqual([
      "--config",
      "/tmp/c.yml",
      "--no-tools",
      "--no-extensions",
      "--no-hooks",
      "--no-skills",
      "--no-lsp",
      "--no-pty",
      "acp",
    ]);
  });

  it("leaves non-omp peers untouched", () => {
    expect(ensureOmpSafetyArgs(process.execPath, ["-e", "script"])).toEqual(["-e", "script"]);
  });
});
