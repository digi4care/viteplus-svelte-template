import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let tempRoot = process.env.AI_CONTENT_WRITER_E2E_ROOT;
if (!tempRoot) {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-content-writer-e2e-"));
  process.env.AI_CONTENT_WRITER_E2E_ROOT = tempRoot;
}
const tempHome = path.join(tempRoot, "home");
const tempXdg = path.join(tempRoot, "xdg");
const tempData = path.join(tempRoot, "blog-data");

fs.mkdirSync(tempHome, { recursive: true });
fs.mkdirSync(tempXdg, { recursive: true });
fs.mkdirSync(tempData, { recursive: true });

process.env.HOME = tempHome;
process.env.XDG_DATA_HOME = tempXdg;
process.env.BLOG_DATA_DIR = tempData;

const port = 5179;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "on-first-retry",
    launchOptions: { executablePath: "/etc/profiles/per-user/digi4care/bin/google-chrome" },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `vp dev --port ${port} --host 127.0.0.1`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      HOME: tempHome,
      XDG_DATA_HOME: tempXdg,
      BLOG_DATA_DIR: tempData,
    },
  },
});
