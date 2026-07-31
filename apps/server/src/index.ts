import { PRODUCT_NAME } from "@cham/shared";

import { createAppServer } from "./app.js";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { attachRealtimeServer } from "./realtime.js";
import { shutdownServer } from "./shutdown.js";

let ready = false;
let shuttingDown = false;
const server = createAppServer({
  isReady: () => ready && !shuttingDown,
  staticDirectory: config.staticDirectory,
});
const { io } = attachRealtimeServer(server, {
  allowedOrigins: config.allowedOrigins,
  maxConnections: config.maxConnections,
  maxPayloadBytes: config.maxPayloadBytes,
  roomTtlMs: config.roomTtlMs,
  logger,
});

server.listen(config.port, config.host, () => {
  ready = true;
  logger.log("info", "server_started", {
    product: PRODUCT_NAME,
    host: config.host,
    port: config.port,
  });
});

const handleShutdown = (signal: string): void => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  ready = false;
  void shutdownServer(signal, server, io, config.shutdownGraceMs, logger).catch(
    () => {
      logger.log("error", "shutdown_failed", { signal });
      process.exitCode = 1;
    },
  );
};

process.once("SIGTERM", () => handleShutdown("SIGTERM"));
process.once("SIGINT", () => handleShutdown("SIGINT"));
