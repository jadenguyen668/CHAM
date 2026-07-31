import { createRequire } from "node:module";
import console from "node:console";
import process from "node:process";
import { URL } from "node:url";

const require = createRequire(
  new URL("../apps/server/package.json", import.meta.url),
);
const { io } = require("socket.io-client");

const publicUrl = process.env.PUBLIC_URL ?? "http://localhost:3000";
const roomTotal = Math.max(
  1,
  Math.min(20, Number.parseInt(process.env.LOAD_TEST_ROOMS ?? "2", 10) || 2),
);
const clients = [];

const connect = () =>
  new Promise((resolve, reject) => {
    const socket = io(publicUrl, {
      forceNew: true,
      reconnection: false,
      transports: ["websocket"],
      timeout: 8_000,
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });

const request = (socket, event, payload) =>
  new Promise((resolve) => socket.emit(event, payload, resolve));

try {
  for (let roomIndex = 0; roomIndex < roomTotal; roomIndex += 1) {
    const roomClients = await Promise.all(
      Array.from({ length: 8 }, () => connect()),
    );
    clients.push(...roomClients);
    const creator = roomClients[0];
    if (!creator) {
      throw new Error("Load room has no creator.");
    }
    const created = await request(creator, "room:create", {});
    if (!created.ok) {
      throw new Error(`Room ${roomIndex + 1} could not be created.`);
    }
    const joins = await Promise.all(
      roomClients
        .slice(1)
        .map((client) =>
          request(client, "room:join", { roomCode: created.roomCode }),
        ),
    );
    if (joins.some((result) => !result.ok || result.participantCount > 8)) {
      throw new Error(`Room ${roomIndex + 1} did not reach safe capacity.`);
    }
  }

  console.log(
    JSON.stringify({
      status: "passed",
      rooms: roomTotal,
      connectedClients: clients.length,
      participantsPerRoom: 8,
    }),
  );
} finally {
  clients.forEach((client) => client.disconnect());
}
