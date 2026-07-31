import type { RemoteTouchEvent, TouchPhase } from "@cham/shared";
import { describe, expect, it } from "vitest";

import { RemoteEventFilter } from "../src/network/RemoteEventFilter";

const NOW = 1_750_000_000_000;
const event = (
  phase: TouchPhase,
  sequence: number,
  overrides: Partial<RemoteTouchEvent> = {},
): RemoteTouchEvent => ({
  x: 0.5,
  y: 0.5,
  intensity: 0.7,
  durationMs: 100,
  eventId: `event_${phase}_${sequence}`,
  gestureId: "gesture_123456",
  sequence,
  sentAtMs: NOW,
  senderId: "peer-1",
  serverReceivedAtMs: NOW,
  ...overrides,
});

describe("RemoteEventFilter", () => {
  it("drops duplicate, stale, and out-of-order remote events", () => {
    const filter = new RemoteEventFilter();
    const start = event("start", 0);
    expect(filter.accept("start", start, NOW)).toBe(true);
    expect(filter.accept("start", start, NOW)).toBe(false);
    expect(filter.accept("move", event("move", 2), NOW)).toBe(true);
    expect(filter.accept("move", event("move", 1), NOW)).toBe(false);
    expect(
      filter.accept(
        "move",
        event("move", 3, { serverReceivedAtMs: NOW - 2_001 }),
        NOW,
      ),
    ).toBe(false);
  });

  it("clears reconnect state without replaying an old gesture", () => {
    const filter = new RemoteEventFilter();
    expect(filter.accept("start", event("start", 0), NOW)).toBe(true);
    filter.clear();
    expect(filter.accept("start", event("start", 0), NOW)).toBe(true);
  });
});
