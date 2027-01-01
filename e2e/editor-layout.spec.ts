import { expect, test, type APIRequestContext } from "@playwright/test";
import { waitForEditorHydrated } from "./editor-helpers";

async function createDraft(request: APIRequestContext, title: string): Promise<number> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { location?: string };
  const postId = Number(body.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  return postId;
}

async function gridColumnCount(page: import("@playwright/test").Page, selector: string) {
  return page.evaluate((sel) => {
    const element = document.querySelector(sel);
    if (!element) return -1;
    return getComputedStyle(element).gridTemplateColumns.split(/\s+/).length;
  }, selector);
}

test.describe("home KPI grid breakpoints", () => {
  test("one column on phones, two mid-width, five on wide screens", async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Writing overview" })).toBeVisible();
    expect(await gridColumnCount(page, ".kpi-grid")).toBe(1);

    await page.setViewportSize({ width: 800, height: 900 });
    expect(await gridColumnCount(page, ".kpi-grid")).toBe(2);

    await page.setViewportSize({ width: 1440, height: 1000 });
    expect(await gridColumnCount(page, ".kpi-grid")).toBe(5);
  });

  test("no horizontal page overflow at layout breakpoints", async ({ page }) => {
    for (const width of [390, 760, 900, 1180, 1360, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `home overflow at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
});

test("editor panels are sticky at 1440px and drawers below 1360px", async ({ page, request }) => {
  const postId = await createDraft(request, `Layout sticky ${Date.now()}`);

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`/posts/${postId}`);
  // SSR renders the toolbar before hydration; wait until the editor is ready
  // so clicks hit attached handlers.
  await waitForEditorHydrated(page);
  const overview = page.getByRole("complementary", { name: "Document Overview" });
  await expect(overview).toBeVisible({ timeout: 10_000 });
  expect(await overview.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");

  await page.setViewportSize({ width: 1200, height: 900 });
  await expect(overview).toBeHidden();
  const toggle = page.locator('button[aria-label="Document Overview"]');
  await toggle.click();
  await expect(overview).toBeVisible();
  expect(await overview.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

  await page.keyboard.press("Escape");
  await expect(overview).toBeHidden();
  await expect(page.evaluate(() => document.body.style.overflow)).resolves.toBe("");
  await expect(toggle).toBeFocused();
});

test("settings renders two panes at 1280px and one column at 800px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings", level: 2 })).toBeVisible();
  expect(await gridColumnCount(page, ".settings-page")).toBe(2);

  await page.setViewportSize({ width: 800, height: 1000 });
  expect(
    await page.evaluate(() => getComputedStyle(document.querySelector(".settings-page")!).display),
  ).toBe("flex");
});
