import type { AddressInfo } from "node:net";

import { io as createClient } from "socket.io-client";
import { describe, expect, it, vi } from "vitest";

import { createAppServer } from "./app.js";
import type { Logger } from "./logger.js";
import { attachRealtimeServer } from "./realtime.js";
import { shutdownServer } from "./shutdown.js";

describe("graceful shutdown", () => {
  it("disconnects sockets and closes the HTTP server", async () => {
    const logger: Logger = { log: vi.fn() };
    const httpServer = createAppServer();
    const { io } = attachRealtimeServer(httpServer, { logger });
    await new Promise<void>((resolve) =>
      httpServer.listen(0, "127.0.0.1", resolve),
    );
    const { port } = httpServer.address() as AddressInfo;
    const client = createClient(`http://127.0.0.1:${port}`, {
      transports: ["websocket"],
    });
    await new Promise<void>((resolve, reject) => {
      client.once("connect", () => resolve());
      client.once("connect_error", reject);
    });
    const disconnected = new Promise<void>((resolve) =>
      client.once("disconnect", () => resolve()),
    );

    await shutdownServer("SIGTERM", httpServer, io, 500, logger);

    await expect(disconnected).resolves.toBeUndefined();
    expect(httpServer.listening).toBe(false);
    expect(logger.log).toHaveBeenCalledWith("info", "shutdown_completed", {
      signal: "SIGTERM",
    });
  });
});
