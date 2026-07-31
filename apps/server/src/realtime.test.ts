import type { AddressInfo } from "node:net";

import {
  type ClientToServerEvents,
  type RemoteTouchEvent,
  type RoomPresence,
  type RoomResponse,
  type ServerToClientEvents,
  type TouchPayload,
} from "@cham/shared";
import { type Server as SocketServer } from "socket.io";
import { io as createClient, type Socket } from "socket.io-client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createAppServer } from "./app.js";
import type { Logger } from "./logger.js";
import { attachRealtimeServer, type RealtimeOptions } from "./realtime.js";

type TestClient = Socket<ServerToClientEvents, ClientToServerEvents>;

interface TestContext {
  io: SocketServer;
  clients: TestClient[];
}

const contexts: TestContext[] = [];
const silentLogger: Logger = {
  log: () => undefined,
};

const closeSocketServer = (io: SocketServer): Promise<void> =>
  new Promise((resolve) => io.close(() => resolve()));

afterEach(async () => {
  await Promise.all(
    contexts.splice(0).map(async ({ clients, io }) => {
      clients.forEach((client) => client.disconnect());
      await closeSocketServer(io);
    }),
  );
});

const startServer = async (
  options: RealtimeOptions = {},
): Promise<{
  connect: (clientOptions?: {
    extraHeaders?: Record<string, string>;
  }) => Promise<TestClient>;
  context: TestContext;
  roomCount: () => number;
  serverOrigin: string;
}> => {
  const httpServer = createAppServer();
  const { io, rooms } = attachRealtimeServer(httpServer, {
    logger: silentLogger,
    ...options,
  });
  const context: TestContext = { io, clients: [] };
  contexts.push(context);

  await new Promise<void>((resolve) =>
    httpServer.listen(0, "127.0.0.1", resolve),
  );
  const { port } = httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${port}`;

  return {
    context,
    roomCount: () => rooms.roomCount,
    serverOrigin: url,
    connect: (clientOptions = {}) =>
      new Promise<TestClient>((resolve, reject) => {
        const client: TestClient = createClient(url, {
          forceNew: true,
          reconnection: false,
          transports: ["websocket"],
          ...clientOptions,
        });
        context.clients.push(client);
        client.once("connect", () => resolve(client));
        client.once("connect_error", reject);
      }),
  };
};

const createRoom = (client: TestClient): Promise<RoomResponse> =>
  new Promise((resolve) => client.emit("room:create", {}, resolve));

const joinRoom = (
  client: TestClient,
  roomCode: string,
): Promise<RoomResponse> =>
  new Promise((resolve) => client.emit("room:join", { roomCode }, resolve));

const leaveRoom = (client: TestClient): Promise<RoomResponse> =>
  new Promise((resolve) => client.emit("room:leave", {}, resolve));

const nextPresence = (client: TestClient): Promise<RoomPresence> =>
  new Promise((resolve) => client.once("room:presence", resolve));

const waitForServer = (durationMs = 30): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, durationMs));

const touchEvent = (
  sequence: number,
  overrides: Partial<TouchPayload> = {},
): TouchPayload => ({
  x: 0.25,
  y: 0.7,
  intensity: 0.8,
  durationMs: sequence === 0 ? 0 : 120,
  eventId: `event_${sequence}_${Math.random().toString(36).slice(2)}`,
  gestureId: "gesture_123456",
  sequence,
  sentAtMs: Date.now(),
  ...overrides,
});

describe("realtime room handlers", () => {
  it("creates a room with a six-character code", async () => {
    const server = await startServer();
    const creator = await server.connect();

    const response = await createRoom(creator);

    expect(response).toMatchObject({
      ok: true,
      participantCount: 1,
    });
    if (response.ok) {
      expect(response.roomCode).toMatch(/^[A-Z0-9]{6}$/);
    }
    expect(server.roomCount()).toBe(1);
  });

  it("allows another client to join and updates presence", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    const creatorPresence = nextPresence(creator);

    const joined = await joinRoom(guest, created.roomCode);

    expect(joined).toEqual({
      ok: true,
      roomCode: created.roomCode,
      participantCount: 2,
    });
    await expect(creatorPresence).resolves.toEqual({
      roomCode: created.roomCode,
      participantCount: 2,
    });
  });

  it("rejects malformed and unknown room codes", async () => {
    const server = await startServer();
    const client = await server.connect();

    await expect(joinRoom(client, "bad")).resolves.toMatchObject({
      ok: false,
      error: { code: "INVALID_PAYLOAD" },
    });
    await expect(joinRoom(client, "ABC123")).resolves.toMatchObject({
      ok: false,
      error: { code: "ROOM_NOT_FOUND" },
    });
  });

  it("rejects the ninth participant", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }

    for (let index = 0; index < 7; index += 1) {
      const guest = await server.connect();
      await expect(joinRoom(guest, created.roomCode)).resolves.toMatchObject({
        ok: true,
      });
    }

    const ninthClient = await server.connect();
    await expect(
      joinRoom(ninthClient, created.roomCode),
    ).resolves.toMatchObject({
      ok: false,
      error: { code: "ROOM_FULL" },
    });
  });

  it("decreases presence when a participant leaves", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    await joinRoom(guest, created.roomCode);
    const creatorPresence = nextPresence(creator);

    const response = await leaveRoom(guest);

    expect(response).toEqual({
      ok: true,
      roomCode: created.roomCode,
      participantCount: 1,
    });
    await expect(creatorPresence).resolves.toEqual({
      roomCode: created.roomCode,
      participantCount: 1,
    });
  });

  it("cleans up presence after an unexpected disconnect", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    await joinRoom(guest, created.roomCode);
    const creatorPresence = nextPresence(creator);

    guest.disconnect();

    await expect(creatorPresence).resolves.toEqual({
      roomCode: created.roomCode,
      participantCount: 1,
    });
  });

  it("deletes a room when its last participant disconnects", async () => {
    const server = await startServer();
    const creator = await server.connect();
    await createRoom(creator);

    creator.disconnect();

    await vi.waitFor(() => expect(server.roomCount()).toBe(0));
  });

  it("rate limits repeated room actions per client", async () => {
    const server = await startServer({
      rateLimit: { maxActions: 1, windowMs: 60_000 },
    });
    const client = await server.connect();
    await createRoom(client);

    await expect(leaveRoom(client)).resolves.toMatchObject({
      ok: false,
      error: { code: "RATE_LIMITED" },
    });
  });

  it("broadcasts start, move, and end to peers without echoing the sender", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    await joinRoom(guest, created.roomCode);

    let senderEventCount = 0;
    creator.on("touch:start", () => {
      senderEventCount += 1;
    });
    creator.on("touch:move", () => {
      senderEventCount += 1;
    });
    creator.on("touch:end", () => {
      senderEventCount += 1;
    });

    const startEvent = new Promise<RemoteTouchEvent>((resolve) =>
      guest.once("touch:start", resolve),
    );
    const touch = touchEvent(0);

    creator.emit("touch:start", touch);
    const receivedStart = await startEvent;
    const moveEvent = new Promise<RemoteTouchEvent>((resolve) =>
      guest.once("touch:move", resolve),
    );
    creator.volatile.emit("touch:move", touchEvent(1));
    const receivedMove = await moveEvent;
    const endEvent = new Promise<RemoteTouchEvent>((resolve) =>
      guest.once("touch:end", resolve),
    );
    creator.emit("touch:end", touchEvent(2));
    const receivedEnd = await endEvent;

    const received = [receivedStart, receivedMove, receivedEnd];
    for (const event of received) {
      expect(event).toMatchObject({
        x: touch.x,
        y: touch.y,
        intensity: touch.intensity,
        senderId: creator.id,
      });
    }
    expect(senderEventCount).toBe(0);
  });

  it("drops invalid touch payloads", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    await joinRoom(guest, created.roomCode);
    let receivedCount = 0;
    guest.on("touch:start", () => {
      receivedCount += 1;
    });

    creator.emit("touch:start", {
      ...touchEvent(0),
      intensity: 2,
    } as TouchPayload);
    creator.emit("touch:start", {
      ...touchEvent(0),
      durationMs: 6_000,
    } as TouchPayload);
    await waitForServer();

    expect(receivedCount).toBe(0);
  });

  it("rate limits touch spam per client", async () => {
    const server = await startServer({
      touchRateLimit: { maxActions: 1, windowMs: 60_000 },
    });
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    await joinRoom(guest, created.roomCode);
    let receivedCount = 0;
    guest.on("touch:start", () => {
      receivedCount += 1;
    });
    const touch = touchEvent(0);

    creator.emit("touch:start", touch);
    creator.emit("touch:start", touchEvent(0, { gestureId: "gesture_654321" }));
    await waitForServer();

    expect(receivedCount).toBe(1);
  });

  it("drops duplicate, stale, and out-of-order touch events", async () => {
    const server = await startServer();
    const creator = await server.connect();
    const guest = await server.connect();
    const created = await createRoom(creator);
    if (!created.ok) {
      throw new Error("Room creation failed.");
    }
    await joinRoom(guest, created.roomCode);
    let receivedCount = 0;
    guest.on("touch:start", () => {
      receivedCount += 1;
    });
    guest.on("touch:move", () => {
      receivedCount += 1;
    });

    const start = touchEvent(0);
    const receivedStart = new Promise<void>((resolve) =>
      guest.once("touch:start", () => resolve()),
    );
    creator.emit("touch:start", start);
    await receivedStart;
    creator.emit("touch:start", start);
    const receivedMove = new Promise<void>((resolve) =>
      guest.once("touch:move", () => resolve()),
    );
    creator.emit("touch:move", touchEvent(2));
    await receivedMove;
    creator.emit("touch:move", touchEvent(1));
    creator.emit(
      "touch:start",
      touchEvent(0, {
        gestureId: "gesture_stale_123",
        sentAtMs: Date.now() - 2_000,
      }),
    );
    await waitForServer();

    expect(receivedCount).toBe(2);
  });

  it("validates and acknowledges network pings", async () => {
    const server = await startServer();
    const client = await server.connect();
    const sentAtMs = Date.now();

    const pong = await new Promise<{ pingId: string; sentAtMs: number }>(
      (resolve) =>
        client.emit(
          "network:ping",
          { pingId: "ping_12345678", sentAtMs },
          resolve,
        ),
    );

    expect(pong).toMatchObject({ pingId: "ping_12345678", sentAtMs });
  });

  it("rejects connections above the configured capacity", async () => {
    const server = await startServer({ maxConnections: 1 });
    await server.connect();
    await expect(server.connect()).rejects.toBeDefined();
  });

  it("rejects browser origins outside the configured CORS list", async () => {
    const server = await startServer({
      allowedOrigins: ["http://allowed.example"],
    });
    await expect(
      server.connect({
        extraHeaders: { Origin: "http://blocked.example" },
      }),
    ).rejects.toBeDefined();
  });

  it("accepts the production browser from the same server origin", async () => {
    const server = await startServer({
      allowedOrigins: ["http://localhost:5173"],
    });
    await expect(
      server.connect({
        extraHeaders: { Origin: server.serverOrigin },
      }),
    ).resolves.toBeDefined();
  });

  it("disconnects a client that exceeds the payload size limit", async () => {
    const server = await startServer({ maxPayloadBytes: 256 });
    const client = await server.connect();
    const disconnected = new Promise<void>((resolve) =>
      client.once("disconnect", () => resolve()),
    );

    client.emit("touch:start", {
      ...touchEvent(0),
      padding: "x".repeat(1_000),
    } as TouchPayload);

    await expect(disconnected).resolves.toBeUndefined();
  });

  it("expires inactive rooms and lets the client create another", async () => {
    const server = await startServer({
      roomTtlMs: 20,
      expiryIntervalMs: 5,
    });
    const client = await server.connect();
    await createRoom(client);
    const expired = new Promise<void>((resolve) =>
      client.once("room:expired", resolve),
    );

    await expect(expired).resolves.toBeUndefined();
    expect(server.roomCount()).toBe(0);
    await expect(createRoom(client)).resolves.toMatchObject({ ok: true });
  });
});
