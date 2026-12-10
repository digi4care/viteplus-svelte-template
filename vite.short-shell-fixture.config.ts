import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { mergeConfig, type Plugin } from "vite";
import baseConfig from "./vite.config";

const fixtureHtml = readFileSync(
  fileURLToPath(new URL("./src/lib/test/short-content-shell.html", import.meta.url)),
  "utf8",
);

const shortShellFixture: Plugin = {
  name: "short-shell-test-fixture",
  enforce: "pre",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__test/short-content-shell.html", (_request, response) => {
      response.statusCode = 200;
      response.setHeader("Content-Type", "text/html");
      response.end(fixtureHtml);
    });
  },
};

export default mergeConfig(baseConfig, { plugins: [shortShellFixture] });
