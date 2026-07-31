import { describe, expect, it } from "vitest";

import {
  createRoomPayloadSchema,
  joinRoomPayloadSchema,
  roomCodeSchema,
  touchPayloadSchema,
} from "./schemas.js";

describe("room schemas", () => {
  const eventMetadata = {
    eventId: "event_123456",
    gestureId: "gesture_123456",
    sequence: 0,
    sentAtMs: 1_750_000_000_000,
  };
  it("accepts only six uppercase letters or digits as room codes", () => {
    expect(roomCodeSchema.safeParse("A1B2C3").success).toBe(true);
    expect(roomCodeSchema.safeParse("abc123").success).toBe(false);
    expect(roomCodeSchema.safeParse("ABC12").success).toBe(false);
    expect(roomCodeSchema.safeParse("ABC-12").success).toBe(false);
  });

  it("rejects unknown properties in client payloads", () => {
    expect(createRoomPayloadSchema.safeParse({ injected: true }).success).toBe(
      false,
    );
    expect(
      joinRoomPayloadSchema.safeParse({
        roomCode: "A1B2C3",
        participantCount: 99,
      }).success,
    ).toBe(false);
  });

  it("validates normalized touch coordinates, intensity, and duration", () => {
    expect(
      touchPayloadSchema.safeParse({
        x: 0.25,
        y: 0.75,
        intensity: 0.8,
        durationMs: 350,
        ...eventMetadata,
      }).success,
    ).toBe(true);
    expect(
      touchPayloadSchema.safeParse({
        x: 1.1,
        y: 0.5,
        intensity: 0.8,
        durationMs: 350,
        ...eventMetadata,
      }).success,
    ).toBe(false);
    expect(
      touchPayloadSchema.safeParse({
        x: 0.5,
        y: 0.5,
        intensity: -0.1,
        durationMs: 350,
        ...eventMetadata,
      }).success,
    ).toBe(false);
    expect(
      touchPayloadSchema.safeParse({
        x: 0.5,
        y: 0.5,
        intensity: 0.8,
        durationMs: 5_001,
        ...eventMetadata,
      }).success,
    ).toBe(false);
  });

  it("rejects a sender identity supplied by a client", () => {
    expect(
      touchPayloadSchema.safeParse({
        x: 0.5,
        y: 0.5,
        intensity: 0.8,
        durationMs: 100,
        ...eventMetadata,
        senderId: "forged",
      }).success,
    ).toBe(false);
  });
});
