import { expect, test } from "vite-plus/test";
import {
  readThemePreference,
  resolveThemeMode,
  writeThemePreference,
  type ThemeMode,
} from "./theme";

test("missing and invalid stored preferences default to system", () => {
  expect(readThemePreference(() => ({ getItem: () => null }))).toBe("system");

  for (const value of ["", "sepia", "auto"]) {
    expect(readThemePreference(() => ({ getItem: () => value }))).toBe("system");
  }
});

test("storage access and method errors are handled safely", () => {
  expect(
    readThemePreference(() => {
      throw new Error("storage unavailable");
    }),
  ).toBe("system");
  expect(
    readThemePreference(() => ({
      getItem() {
        throw new Error("read blocked");
      },
    })),
  ).toBe("system");

  expect(() =>
    writeThemePreference(() => {
      throw new Error("storage unavailable");
    }, "dark"),
  ).not.toThrow();

  let attemptedWrite = false;
  expect(() =>
    writeThemePreference(
      () => ({
        setItem() {
          attemptedWrite = true;
          throw new Error("write blocked");
        },
      }),
      "light",
    ),
  ).not.toThrow();
  expect(attemptedWrite).toBe(true);
});

test("selected preferences persist, including system", () => {
  let stored: string | null = null;
  const storage = {
    getItem(key: string) {
      return key === "theme" ? stored : null;
    },
    setItem(key: string, value: string) {
      if (key === "theme") stored = value;
    },
  };

  const modes: ThemeMode[] = ["system", "light", "dark"];
  for (const mode of modes) {
    writeThemePreference(() => storage, mode);
    expect(stored).toBe(mode);
    expect(readThemePreference(() => storage)).toBe(mode);
  }
});

test("explicit modes override either system preference", () => {
  for (const mode of ["light", "dark"] as const) {
    expect(resolveThemeMode(mode, false)).toBe(mode);
    expect(resolveThemeMode(mode, true)).toBe(mode);
  }
});

test("system mode follows the current system preference", () => {
  expect(resolveThemeMode("system", false)).toBe("light");
  expect(resolveThemeMode("system", true)).toBe("dark");
});
