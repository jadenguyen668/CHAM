import { execFile, spawn } from "node:child_process";
import console from "node:console";
import { promisify } from "node:util";
import { resolve } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const execFileAsync = promisify(execFile);
const fetchUrl = globalThis.fetch;
const root = resolve(import.meta.dirname, "..");
const publicUrl = "http://localhost:3100";
const environment = {
  ...process.env,
  CORS_ORIGINS: publicUrl,
  PUBLIC_URL: publicUrl,
  SERVER_PORT: "3100",
  STATIC_DIR: resolve(root, "apps/client/dist"),
};

const server = spawn(
  process.execPath,
  [resolve(root, "apps/server/dist/index.js")],
  {
    cwd: root,
    env: environment,
    stdio: ["ignore", "pipe", "pipe"],
  },
);

let stderr = "";
server.stderr.setEncoding("utf8");
server.stderr.on("data", (chunk) => {
  stderr += chunk;
});

const waitUntilReady = async () => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const response = await fetchUrl(`${publicUrl}/ready`);
      if (response.ok) {
        return;
      }
    } catch {
      // Startup is still in progress.
    }
    await delay(250);
  }
  throw new Error(`Production server did not become ready. ${stderr}`);
};

try {
  await waitUntilReady();
  const home = await fetchUrl(publicUrl);
  const html = await home.text();
  if (!home.ok || !html.includes('id="app"')) {
    throw new Error("Production client was not served from the server origin.");
  }

  const smoke = await execFileAsync(
    process.execPath,
    [resolve(root, "scripts/smoke-test.mjs")],
    { cwd: root, env: environment },
  );
  const load = await execFileAsync(
    process.execPath,
    [resolve(root, "scripts/load-test.mjs")],
    { cwd: root, env: environment },
  );

  console.log(smoke.stdout.trim());
  console.log(load.stdout.trim());
  console.log(
    JSON.stringify({
      status: "passed",
      mode: "production-single-origin",
      publicUrl,
    }),
  );
} finally {
  if (server.exitCode === null) {
    await new Promise((resolveExit) => {
      server.once("exit", resolveExit);
      server.kill("SIGTERM");
    });
  }
}
