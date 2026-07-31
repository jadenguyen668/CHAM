import { createRequire } from "node:module";
import console from "node:console";
import process from "node:process";
import { setTimeout } from "node:timers";
import { URL } from "node:url";

const require = createRequire(
  new URL("../apps/server/package.json", import.meta.url),
);
const { io } = require("socket.io-client");
const fetchUrl = globalThis.fetch;

const publicUrl = process.env.PUBLIC_URL ?? "http://localhost:3000";
const url = new URL(publicUrl);
if (
  url.protocol !== "https:" &&
  url.hostname !== "localhost" &&
  url.hostname !== "127.0.0.1"
) {
  throw new Error("Public smoke tests require HTTPS.");
}

const withTimeout = (promise, label, timeoutMs = 8_000) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out.`)), timeoutMs),
    ),
  ]);

const fetchStatus = async (path, expectedStatus) => {
  const response = await fetchUrl(new URL(path, url));
  if (response.status !== expectedStatus) {
    throw new Error(`${path} returned HTTP ${response.status}.`);
  }
  return response.json();
};

const connect = () =>
  withTimeout(
    new Promise((resolve, reject) => {
      const socket = io(publicUrl, {
        forceNew: true,
        reconnection: false,
        transports: ["websocket"],
      });
      socket.once("connect", () => resolve(socket));
      socket.once("connect_error", reject);
    }),
    "Socket connection",
  );

const request = (socket, event, payload) =>
  withTimeout(
    new Promise((resolve) => socket.emit(event, payload, resolve)),
    event,
  );

const clients = [];
try {
  const health = await fetchStatus("/health", 200);
  const ready = await fetchStatus("/ready", 200);
  if (health.status !== "ok" || ready.status !== "ready") {
    throw new Error("Health or readiness body is invalid.");
  }

  const creator = await connect();
  const guest = await connect();
  clients.push(creator, guest);
  const created = await request(creator, "room:create", {});
  if (!created.ok) {
    throw new Error("Room creation failed.");
  }
  const joined = await request(guest, "room:join", {
    roomCode: created.roomCode,
  });
  if (!joined.ok || joined.participantCount !== 2) {
    throw new Error("Second participant could not join.");
  }

  const gestureId = `smoke_${Date.now()}`;
  const received = withTimeout(
    new Promise((resolve) => guest.once("touch:start", resolve)),
    "Remote touch",
  );
  creator.emit("touch:start", {
    x: 0.5,
    y: 0.5,
    intensity: 0.7,
    durationMs: 0,
    eventId: `event_${Date.now()}`,
    gestureId,
    sequence: 0,
    sentAtMs: Date.now(),
  });
  await received;
  console.log(
    JSON.stringify({
      status: "passed",
      publicUrl,
      checks: ["health", "ready", "room", "remote_touch"],
    }),
  );
} finally {
  clients.forEach((client) => client.disconnect());
}
