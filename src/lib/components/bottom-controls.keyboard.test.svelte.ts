// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import { cleanup, render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import BottomControlsHarness from "../test/BottomControlsHarness.svelte";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

function renderBottomControls() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
  window.localStorage.clear();
  render(BottomControlsHarness);
}

test("bottom navigation links activate with Enter", async () => {
  renderBottomControls();
  const user = userEvent.setup();
  const navigation = screen.getByRole("navigation", { name: "Primary navigation" });
  const homeLink = within(navigation).getByRole("link", { name: "Home" });

  await user.tab();
  expect(document.activeElement).toBe(homeLink);
  await user.keyboard("{Enter}");

  expect(window.location.hash).toBe("#home");
});

test("theme trigger opens with Space, Tab enters its radio group, and Escape restores focus", async () => {
  renderBottomControls();
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Choose color theme" });
  await user.tab();
  await user.tab();
  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(trigger);

  await user.keyboard(" ");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");

  const systemRadio = screen.getByRole("radio", { name: "System" }) as HTMLInputElement;
  await waitFor(() => expect(systemRadio.checked).toBe(true));
  await user.tab();
  expect(document.activeElement).toBe(systemRadio);

  await user.keyboard("{Escape}");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});

test("arrow keys select a theme from the open radio group", async () => {
  renderBottomControls();
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Choose color theme" });
  await user.tab();
  await user.tab();
  await user.tab();
  await user.tab();
  expect(document.activeElement).toBe(trigger);

  await user.keyboard(" ");
  const systemRadio = screen.getByRole("radio", { name: "System" }) as HTMLInputElement;
  const lightRadio = screen.getByRole("radio", { name: "Light" }) as HTMLInputElement;
  await waitFor(() => expect(systemRadio.checked).toBe(true));
  await user.tab();
  expect(document.activeElement).toBe(systemRadio);

  await user.keyboard("{ArrowRight}");

  expect(lightRadio.checked).toBe(true);
  expect(document.documentElement.dataset.themeMode).toBe("light");
  expect(window.localStorage.getItem("theme")).toBe("light");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});
