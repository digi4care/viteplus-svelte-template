// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import { cleanup, render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import BottomControlsHarness from "../test/BottomControlsHarness.svelte";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.pushState({}, "", "/");
});

function renderBottomControls(pathname = "/", storedLastArticleId?: string) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
  window.localStorage.clear();
  if (storedLastArticleId) {
    window.localStorage.setItem("draftroom.lastArticleId", storedLastArticleId);
  }
  window.history.pushState({}, "", pathname);
  render(BottomControlsHarness, { props: { pathname } });
}

test("workspace navigation links to real routes and marks the matching section current", async () => {
  renderBottomControls();
  const navigation = screen.getByRole("navigation", { name: "Workspace" });
  const brandLink = screen.getByRole("link", { name: "Draftroom" });
  const homeLink = within(navigation).getByRole("link", { name: "Home" });
  const postsLink = within(navigation).getByRole("link", { name: "Articles" });
  const editorLink = within(navigation).getByRole("link", { name: "Editor" });

  expect(brandLink.getAttribute("href")).toBe("/");
  expect(homeLink.getAttribute("href")).toBe("/");
  expect(postsLink.getAttribute("href")).toBe("/posts");
  expect(editorLink.getAttribute("href")).toBe("/posts/new");
  expect(homeLink.getAttribute("aria-current")).toBe("page");
  expect(postsLink.getAttribute("aria-current")).toBeNull();
  expect(editorLink.getAttribute("aria-current")).toBeNull();

  cleanup();
  renderBottomControls("/posts/42");
  expect(screen.getByRole("link", { name: "Editor" }).getAttribute("aria-current")).toBe("page");

  cleanup();
  renderBottomControls("/", "42");
  await waitFor(() =>
    expect(screen.getByRole("link", { name: "Editor" }).getAttribute("href")).toBe("/posts/42"),
  );
});

test("mobile navigation opens and Escape dismisses the drawer", async () => {
  renderBottomControls();
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Open navigation" });

  await user.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("button", { name: "Close navigation" })).toBeTruthy();

  await user.keyboard("{Escape}");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("button", { name: "Close navigation" })).toBeNull();
});

test("theme trigger opens with Space, Tab enters its radio group, and Escape restores focus", async () => {
  renderBottomControls();
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Choose color theme" });
  trigger.focus();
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
  trigger.focus();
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
