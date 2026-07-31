import type { RemoteTouchEvent } from "@cham/shared";
import { describe, expect, it } from "vitest";

import { RemoteTouchInterpolator } from "../src/game/RemoteTouchInterpolator";

const event = (x: number): RemoteTouchEvent => ({
  x,
  y: 0.5,
  intensity: 0.8,
  durationMs: 100,
  eventId: `event_${String(x).replace(".", "_")}_123`,
  gestureId: "gesture_123456",
  sequence: x === 0 ? 0 : 1,
  sentAtMs: 1_750_000_000_000,
  senderId: "peer-1",
  serverReceivedAtMs: 1_750_000_000_000,
});

describe("RemoteTouchInterpolator", () => {
  it("moves gradually toward a remote target", () => {
    const interpolator = new RemoteTouchInterpolator();
    interpolator.push("start", event(0));
    interpolator.push("move", event(1));
    interpolator.update(16);
    let renderedX = -1;
    interpolator.forEach((x) => {
      renderedX = x;
    });
    expect(renderedX).toBeGreaterThan(0);
    expect(renderedX).toBeLessThan(1);
  });

  it("removes ended touches and clears all state on reconnect", () => {
    const interpolator = new RemoteTouchInterpolator();
    interpolator.push("start", event(0));
    interpolator.push("end", event(1));
    let count = 0;
    interpolator.forEach(() => {
      count += 1;
    });
    expect(count).toBe(0);

    interpolator.push("start", event(0));
    interpolator.clear();
    interpolator.forEach(() => {
      count += 1;
    });
    expect(count).toBe(0);
  });

  it("snaps to the latest target when reduced motion is requested", () => {
    const interpolator = new RemoteTouchInterpolator();
    interpolator.push("start", event(0));
    interpolator.push("move", event(1));
    interpolator.update(16, true);
    let renderedX = -1;
    interpolator.forEach((x) => {
      renderedX = x;
    });
    expect(renderedX).toBe(1);
  });
});
