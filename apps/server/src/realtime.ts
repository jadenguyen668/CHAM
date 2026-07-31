import type { Server as HttpServer } from "node:http";

import {
  createRoomPayloadSchema,
  joinRoomPayloadSchema,
  leaveRoomPayloadSchema,
  networkPingSchema,
  type ClientToServerEvents,
  type InterServerEvents,
  type RoomErrorCode,
  type RoomResponse,
  type RoomResponseCallback,
  type ServerToClientEvents,
  type SocketData,
  type TouchPayload,
  type TouchPhase,
  touchPayloadSchema,
} from "@cham/shared";
import { Server as SocketServer } from "socket.io";

import { config } from "./config.js";
import { logger as defaultLogger, type Logger } from "./logger.js";
import {
  DEFAULT_RATE_LIMIT,
  DEFAULT_TOUCH_RATE_LIMIT,
  FixedWindowRateLimiter,
  type RateLimitOptions,
} from "./rateLimiter.js";
import { RoomRegistry } from "./rooms.js";
import { TouchEventGuard } from "./touchEventGuard.js";

type ChamSocketServer = SocketServer<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export interface RealtimeOptions {
  allowedOrigins?: string[];
  expiryIntervalMs?: number;
  logger?: Logger;
  maxConnections?: number;
  maxPayloadBytes?: number;
  rateLimit?: RateLimitOptions;
  roomTtlMs?: number;
  rooms?: RoomRegistry;
  touchRateLimit?: RateLimitOptions;
}

const socketRoomName = (roomCode: string): string => `room:${roomCode}`;

const failure = (code: RoomErrorCode, message: string): RoomResponse => ({
  ok: false,
  error: { code, message },
});

const safeAcknowledge = (
  acknowledge: RoomResponseCallback | undefined,
  response: RoomResponse,
): void => {
  if (typeof acknowledge === "function") {
    acknowledge(response);
  }
};

export const attachRealtimeServer = (
  httpServer: HttpServer,
  options: RealtimeOptions = {},
): { io: ChamSocketServer; rooms: RoomRegistry } => {
  const rooms =
    options.rooms ??
    new RoomRegistry(undefined, options.roomTtlMs ?? config.roomTtlMs);
  const roomTtlMs = options.roomTtlMs ?? config.roomTtlMs;
  const rateLimit = options.rateLimit ?? DEFAULT_RATE_LIMIT;
  const touchRateLimit = options.touchRateLimit ?? DEFAULT_TOUCH_RATE_LIMIT;
  const log = options.logger ?? defaultLogger;
  const allowedOrigins = options.allowedOrigins ?? config.allowedOrigins;
  const maxConnections = options.maxConnections ?? config.maxConnections;
  const isAllowedRequestOrigin = (
    origin: string | undefined,
    host: string | undefined,
  ): boolean => {
    if (origin === undefined || allowedOrigins.includes(origin)) {
      return true;
    }
    try {
      return host !== undefined && new URL(origin).host === host;
    } catch {
      return false;
    }
  };
  const io: ChamSocketServer = new SocketServer(httpServer, {
    serveClient: false,
    maxHttpBufferSize: options.maxPayloadBytes ?? config.maxPayloadBytes,
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      const forwardedHost = request.headers["x-forwarded-host"];
      const host =
        (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost)
          ?.split(",")[0]
          ?.trim() ?? request.headers.host;
      callback(null, isAllowedRequestOrigin(origin, host));
    },
  });

  io.use((_socket, next) => {
    if (io.engine.clientsCount > maxConnections) {
      log.log("warn", "connection_rejected", { reason: "capacity" });
      next(new Error("Máy chủ đang bận. Vui lòng thử lại sau."));
      return;
    }
    next();
  });

  io.on("connection", (socket) => {
    log.log("info", "socket_connected", {
      connectedSockets: io.engine.clientsCount,
    });
    const limiter = new FixedWindowRateLimiter(rateLimit);
    const touchLimiter = new FixedWindowRateLimiter(touchRateLimit);
    const pingLimiter = new FixedWindowRateLimiter({
      maxActions: 10,
      windowMs: 10_000,
    });
    const touchGuard = new TouchEventGuard();

    const checkRateLimit = (
      acknowledge: RoomResponseCallback | undefined,
    ): boolean => {
      if (limiter.allow()) {
        return true;
      }

      safeAcknowledge(
        acknowledge,
        failure(
          "RATE_LIMITED",
          "Bạn thao tác quá nhanh. Vui lòng thử lại sau.",
        ),
      );
      log.log("warn", "room_action_rejected", { reason: "rate_limit" });
      return false;
    };

    const broadcastTouch = (phase: TouchPhase, payload: TouchPayload): void => {
      if (!touchLimiter.allow()) {
        log.log("warn", "touch_rejected", { reason: "rate_limit" });
        return;
      }

      const parsed = touchPayloadSchema.safeParse(payload);
      const roomCode = socket.data.roomCode;
      const receivedAtMs = Date.now();
      if (
        !parsed.success ||
        !roomCode ||
        !touchGuard.accept(phase, parsed.data, receivedAtMs)
      ) {
        log.log("warn", "touch_rejected", { reason: "invalid_or_stale" });
        return;
      }
      rooms.refresh(roomCode, receivedAtMs);

      const event = {
        ...parsed.data,
        senderId: socket.id,
        serverReceivedAtMs: receivedAtMs,
      };
      const room = socketRoomName(roomCode);

      if (phase === "start") {
        socket.to(room).emit("touch:start", event);
        return;
      }

      if (phase === "move") {
        socket.to(room).volatile.emit("touch:move", event);
        return;
      }

      socket.to(room).emit("touch:end", event);
    };

    socket.on("touch:start", (payload) => broadcastTouch("start", payload));
    socket.on("touch:move", (payload) => broadcastTouch("move", payload));
    socket.on("touch:end", (payload) => broadcastTouch("end", payload));
    socket.on("network:ping", (payload, acknowledge) => {
      const parsed = networkPingSchema.safeParse(payload);
      if (
        !pingLimiter.allow() ||
        !parsed.success ||
        typeof acknowledge !== "function"
      ) {
        return;
      }
      acknowledge({ ...parsed.data, serverTimeMs: Date.now() });
    });

    socket.on("room:create", async (payload, acknowledge) => {
      if (!checkRateLimit(acknowledge)) {
        return;
      }

      if (!createRoomPayloadSchema.safeParse(payload).success) {
        log.log("warn", "room_action_rejected", { reason: "invalid_payload" });
        safeAcknowledge(
          acknowledge,
          failure("INVALID_PAYLOAD", "Dữ liệu tạo phòng không hợp lệ."),
        );
        return;
      }

      if (socket.data.roomCode) {
        safeAcknowledge(
          acknowledge,
          failure("ALREADY_IN_ROOM", "Bạn đang ở trong một phòng."),
        );
        return;
      }

      const roomCode = rooms.create(socket.id);
      socket.data.roomCode = roomCode;
      await socket.join(socketRoomName(roomCode));

      const response = {
        ok: true,
        roomCode,
        participantCount: 1,
      } as const;
      safeAcknowledge(acknowledge, response);
      log.log("info", "room_created", { participantCount: 1 });
    });

    socket.on("room:join", async (payload, acknowledge) => {
      if (!checkRateLimit(acknowledge)) {
        return;
      }

      const parsed = joinRoomPayloadSchema.safeParse(payload);
      if (!parsed.success) {
        log.log("warn", "room_action_rejected", { reason: "invalid_payload" });
        safeAcknowledge(
          acknowledge,
          failure("INVALID_PAYLOAD", "Mã phòng phải có đúng 6 ký tự."),
        );
        return;
      }

      if (socket.data.roomCode) {
        safeAcknowledge(
          acknowledge,
          failure("ALREADY_IN_ROOM", "Bạn đang ở trong một phòng."),
        );
        return;
      }

      const { roomCode } = parsed.data;
      if (!rooms.has(roomCode)) {
        safeAcknowledge(
          acknowledge,
          failure("ROOM_NOT_FOUND", "Không tìm thấy phòng này."),
        );
        return;
      }

      if (rooms.isFull(roomCode)) {
        safeAcknowledge(
          acknowledge,
          failure("ROOM_FULL", "Phòng đã đủ 8 người."),
        );
        return;
      }

      const participantCount = rooms.join(roomCode, socket.id);
      if (participantCount === undefined) {
        safeAcknowledge(
          acknowledge,
          failure("ROOM_FULL", "Phòng đã đủ 8 người."),
        );
        return;
      }

      socket.data.roomCode = roomCode;
      await socket.join(socketRoomName(roomCode));

      const response = {
        ok: true,
        roomCode,
        participantCount,
      } as const;
      io.to(socketRoomName(roomCode)).emit("room:presence", {
        roomCode,
        participantCount,
      });
      safeAcknowledge(acknowledge, response);
      log.log("info", "room_joined", { participantCount });
    });

    socket.on("room:leave", async (payload, acknowledge) => {
      if (!checkRateLimit(acknowledge)) {
        return;
      }

      if (!leaveRoomPayloadSchema.safeParse(payload).success) {
        log.log("warn", "room_action_rejected", { reason: "invalid_payload" });
        safeAcknowledge(
          acknowledge,
          failure("INVALID_PAYLOAD", "Dữ liệu rời phòng không hợp lệ."),
        );
        return;
      }

      const roomCode = socket.data.roomCode;
      if (!roomCode) {
        safeAcknowledge(
          acknowledge,
          failure("NOT_IN_ROOM", "Bạn chưa tham gia phòng nào."),
        );
        return;
      }

      const result = rooms.leave(socket.id, roomCode);
      delete socket.data.roomCode;
      await socket.leave(socketRoomName(roomCode));

      safeAcknowledge(acknowledge, {
        ok: true,
        roomCode,
        participantCount: result?.participantCount ?? 0,
      });

      if (result && !result.deleted) {
        io.to(socketRoomName(roomCode)).emit("room:presence", {
          roomCode,
          participantCount: result.participantCount,
        });
      }
      log.log("info", "room_left", {
        participantCount: result?.participantCount ?? 0,
      });
    });

    socket.on("disconnect", (reason) => {
      const roomCode = socket.data.roomCode;
      if (!roomCode) {
        log.log("info", "socket_disconnected", { reason });
        return;
      }

      const result = rooms.leave(socket.id, roomCode);
      delete socket.data.roomCode;
      if (result && !result.deleted) {
        io.to(socketRoomName(roomCode)).emit("room:presence", {
          roomCode,
          participantCount: result.participantCount,
        });
      }
      log.log("info", "socket_disconnected", {
        reason,
        participantCount: result?.participantCount ?? 0,
      });
    });
  });

  let expiryRunning = false;
  const expireRooms = async (): Promise<void> => {
    if (expiryRunning) {
      return;
    }
    expiryRunning = true;
    try {
      for (const roomCode of rooms.expire()) {
        const room = socketRoomName(roomCode);
        io.to(room).emit("room:expired");
        const sockets = await io.in(room).fetchSockets();
        await Promise.all(
          sockets.map(async (socket) => {
            delete socket.data.roomCode;
            await socket.leave(room);
          }),
        );
        log.log("info", "room_expired", {
          participantCount: sockets.length,
        });
      }
    } finally {
      expiryRunning = false;
    }
  };
  const expiryTimer = setInterval(
    () => void expireRooms(),
    options.expiryIntervalMs ?? Math.min(roomTtlMs, 60_000),
  );
  expiryTimer.unref();
  httpServer.once("close", () => clearInterval(expiryTimer));

  return { io, rooms };
};
