import { expect, type Locator, type Page } from "@playwright/test";

/** Blocks render as article text until clicked; open the edit textarea for a block. */
export async function openBlockEditor(page: Page, blockNumber: number): Promise<Locator> {
  const textbox = page.getByRole("textbox", {
    name: new RegExp(`^Block ${blockNumber} content$`, "i"),
  });
  const editButton = page.getByRole("button", {
    name: new RegExp(`^Edit block ${blockNumber} content$`, "i"),
  });
  // Wait for either the rendered block or its editor to appear.
  await expect(editButton.or(textbox)).toBeVisible({ timeout: 10_000 });
  // The rendered div is not a form control, so fieldset[disabled] does not
  // disable it before hydration: gate on the type select, a real control.
  await expect(
    page.getByRole("combobox", { name: new RegExp(`^Block ${blockNumber} type$`, "i") }),
  ).toBeEnabled({ timeout: 10_000 });
  // Already editing (e.g. right after "Add block"): the textarea is present.
  if ((await editButton.count()) === 0) {
    await expect(textbox).toBeVisible({ timeout: 10_000 });
    return textbox;
  }
  await expect(editButton).toBeEnabled({ timeout: 10_000 });
  await editButton.click();
  await expect(textbox).toBeVisible({ timeout: 10_000 });
  return textbox;
}

/** Hydration gate: the type select is a form control disabled until hydration. */
export async function waitForEditorHydrated(page: Page, blockNumber = 1): Promise<void> {
  await expect(
    page.getByRole("combobox", { name: new RegExp(`^Block ${blockNumber} type$`, "i") }),
  ).toBeEnabled({ timeout: 10_000 });
}
