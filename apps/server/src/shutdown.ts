import type { Server as HttpServer } from "node:http";

import type { Server as SocketServer } from "socket.io";

import type { Logger } from "./logger.js";

export const shutdownServer = async (
  signal: string,
  httpServer: HttpServer,
  io: SocketServer,
  graceMs: number,
  logger: Logger,
): Promise<void> => {
  logger.log("info", "shutdown_started", { signal });
  const forceTimer = setTimeout(() => {
    httpServer.closeAllConnections();
  }, graceMs);
  forceTimer.unref();

  io.disconnectSockets(true);
  await new Promise<void>((resolve) => {
    io.close(() => resolve());
  });
  clearTimeout(forceTimer);
  logger.log("info", "shutdown_completed", { signal });
};
