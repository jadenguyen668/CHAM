import type { TouchPayload, TouchPhase } from "@cham/shared";
import { describe, expect, it } from "vitest";

import { TouchEventGuard } from "./touchEventGuard.js";

const NOW = 1_750_000_000_000;

const event = (
  phase: TouchPhase,
  sequence: number,
  overrides: Partial<TouchPayload> = {},
): TouchPayload => ({
  x: 0.5,
  y: 0.5,
  intensity: 0.7,
  durationMs: phase === "start" ? 0 : 100,
  eventId: `event_${phase}_${sequence}`,
  gestureId: "gesture_123456",
  sequence,
  sentAtMs: NOW,
  ...overrides,
});

describe("TouchEventGuard", () => {
  it("accepts one ordered gesture", () => {
    const guard = new TouchEventGuard();
    expect(guard.accept("start", event("start", 0), NOW)).toBe(true);
    expect(guard.accept("move", event("move", 1), NOW)).toBe(true);
    expect(guard.accept("end", event("end", 2), NOW)).toBe(true);
  });

  it("rejects duplicate event IDs", () => {
    const guard = new TouchEventGuard();
    const start = event("start", 0);
    expect(guard.accept("start", start, NOW)).toBe(true);
    expect(guard.accept("start", start, NOW)).toBe(false);
  });

  it("rejects stale and out-of-order events", () => {
    const guard = new TouchEventGuard();
    expect(guard.accept("start", event("start", 0), NOW)).toBe(true);
    expect(
      guard.accept("move", event("move", 1, { sentAtMs: NOW - 1_501 }), NOW),
    ).toBe(false);
    expect(guard.accept("move", event("move", 2), NOW)).toBe(true);
    expect(guard.accept("move", event("move", 1), NOW)).toBe(false);
  });

  it("rejects movement after a gesture ends", () => {
    const guard = new TouchEventGuard();
    expect(guard.accept("start", event("start", 0), NOW)).toBe(true);
    expect(guard.accept("end", event("end", 1), NOW)).toBe(true);
    expect(guard.accept("move", event("move", 2), NOW)).toBe(false);
  });
});
