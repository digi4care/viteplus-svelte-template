import { expect, test, type APIRequestContext } from "@playwright/test";

async function createClient(request: APIRequestContext, name: string): Promise<string> {
  const response = await request.post("/api/clients", {
    data: { name, note: "", active: true },
  });
  expect(response.status()).toBe(201);
  const body = (await response.json()) as { id: string };
  return body.id;
}

async function createRoute(
  request: APIRequestContext,
  clientId: string,
  name: string,
  isDefault = false,
): Promise<string> {
  const response = await request.post("/api/routes", {
    data: {
      clientId,
      name,
      command: "fake-peer",
      args: [],
      model: "fake-model",
      capability: "",
      active: true,
      isDefault,
      env: {},
    },
  });
  expect(response.status()).toBe(201);
  const body = (await response.json()) as { id: string };
  return body.id;
}

test("removing a route confirms and discloses remapped articles", async ({ page, request }) => {
  const clientId = await createClient(request, `Removal client ${Date.now()}`);
  const firstRouteId = await createRoute(request, clientId, `Removal route A ${Date.now()}`);
  await createRoute(request, clientId, `Removal route B ${Date.now()}`, true);

  const draftResponse = await request.post("/posts/new", {
    form: { title: `Remapped draft ${Date.now()}` },
  });
  const draft = (await draftResponse.json()) as { location?: string };
  const postId = Number(draft.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  const settingsResponse = await request.put(`/posts/${postId}/ai-settings`, {
    data: {
      override: true,
      routeId: firstRouteId,
      model: "",
      thinking: "",
      mode: "",
      toneOverride: false,
      tone: "",
      guidelines: "",
    },
  });
  expect(settingsResponse.status()).toBe(200);

  await page.goto("/settings");
  await page.waitForLoadState("networkidle");
  const routeItem = page.locator("li", { hasText: `Removal route A` }).first();
  await expect(routeItem).toBeVisible({ timeout: 10_000 });
  await routeItem.getByRole("button", { name: "Remove" }).click();

  const dialog = page.getByRole("dialog", { name: /Remove route/ });
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  await expect(dialog.getByText(/will fall back to the global default/)).toBeVisible();
  await expect(dialog.getByText(`Remapped draft`)).toBeVisible();

  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(routeItem).toBeVisible();

  await routeItem.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("dialog", { name: /Remove route/ })).toBeVisible();
  await page
    .getByRole("dialog", { name: /Remove route/ })
    .getByRole("button", { name: "Remove", exact: true })
    .click();
  await expect(page.getByText("Removed.")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(`Removal route A`)).not.toBeVisible();
});

test("removing the last effectively active route is refused", async ({ page, request }) => {
  const clientId = await createClient(request, `Solo client ${Date.now()}`);
  const routeId = await createRoute(request, clientId, `Solo route ${Date.now()}`);
  // The suite shares one database, so deactivate every other active route
  // through the API, leaving this one as the last effectively active route.
  const allRoutes = (await (await request.get("/api/routes")).json()) as {
    routes: Record<string, unknown>[];
  };
  for (const route of allRoutes.routes) {
    if (typeof route.id !== "string" || route.id === routeId || route.active === false) continue;
    const deactivated = await request.put(`/api/routes/${route.id}`, {
      data: { ...route, active: false },
    });
    expect(deactivated.status()).toBe(200);
  }

  await page.goto("/settings");
  await page.waitForLoadState("networkidle");
  const routeItem = page.locator("li", { hasText: `Solo route` }).first();
  await routeItem.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("dialog", { name: /Remove route/ })).toBeVisible({ timeout: 10_000 });
  await page
    .getByRole("dialog", { name: /Remove route/ })
    .getByRole("button", { name: "Remove", exact: true })
    .click();
  await expect(page.getByText(/At least one effectively active route must remain/)).toBeVisible({
    timeout: 10_000,
  });
  await expect(routeItem).toBeVisible();
  expect(routeId).toBeTruthy();
});
