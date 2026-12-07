export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = Exclude<ThemeMode, "system">;

type StorageReader = () => Pick<Storage, "getItem">;
type StorageWriter = () => Pick<Storage, "setItem">;

export function readThemePreference(getStorage: StorageReader): ThemeMode {
  try {
    const value = getStorage().getItem("theme");
    return value === "light" || value === "dark" || value === "system" ? value : "system";
  } catch {
    return "system";
  }
}

export function writeThemePreference(getStorage: StorageWriter, mode: ThemeMode): void {
  try {
    getStorage().setItem("theme", mode);
  } catch {
    return;
  }
}

export function resolveThemeMode(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  return mode === "system" ? (prefersDark ? "dark" : "light") : mode;
}
