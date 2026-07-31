import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createAppServer } from "./app.js";

const openServers: ReturnType<typeof createAppServer>[] = [];
const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    openServers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }
            resolve();
          });
        }),
    ),
  );
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("health endpoint", () => {
  it("returns an OK status", async () => {
    const server = createAppServer();
    openServers.push(server);
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );

    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected a TCP server address.");
    }

    const response = await fetch(`http://127.0.0.1:${address.port}/health`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("reports readiness without exposing internal errors", async () => {
    const server = createAppServer({ isReady: () => false });
    openServers.push(server);
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected a TCP server address.");
    }

    const response = await fetch(`http://127.0.0.1:${address.port}/ready`);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      status: "unavailable",
    });
  });

  it("serves the production client and SPA fallback safely", async () => {
    const directory = await mkdtemp(join(tmpdir(), "cham-static-"));
    temporaryDirectories.push(directory);
    await writeFile(join(directory, "index.html"), "<h1>CHẠM production</h1>");
    const server = createAppServer({ staticDirectory: directory });
    openServers.push(server);
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected a TCP server address.");
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const indexResponse = await fetch(baseUrl);
    expect(indexResponse.status).toBe(200);
    await expect(indexResponse.text()).resolves.toContain("CHẠM production");
    const fallbackResponse = await fetch(`${baseUrl}/room/ABC123`);
    expect(fallbackResponse.status).toBe(200);
    await expect(fallbackResponse.text()).resolves.toContain("CHẠM production");
    const missingAsset = await fetch(`${baseUrl}/missing.js`);
    expect(missingAsset.status).toBe(404);
  });
});
