import { describe, expect, it } from "vitest";

import { RoomRegistry } from "./rooms.js";

describe("RoomRegistry expiry", () => {
  it("refreshes active rooms and expires inactive rooms", () => {
    const rooms = new RoomRegistry(() => "ABC123", 1_000);
    const roomCode = rooms.create("socket-1", 10_000);
    rooms.refresh(roomCode, 10_500);

    expect(rooms.expire(11_000)).toEqual([]);
    expect(rooms.expire(11_501)).toEqual([roomCode]);
    expect(rooms.has(roomCode)).toBe(false);
  });
});
