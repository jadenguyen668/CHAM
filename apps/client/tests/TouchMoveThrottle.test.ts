import { describe, expect, it } from "vitest";

import {
  TOUCH_MOVE_INTERVAL_MS,
  TouchMoveThrottle,
} from "../src/network/TouchMoveThrottle";

describe("TouchMoveThrottle", () => {
  it("allows at most 25 move events per second", () => {
    const throttle = new TouchMoveThrottle();

    expect(throttle.shouldSend(0)).toBe(true);
    expect(throttle.shouldSend(10)).toBe(false);
    expect(throttle.shouldSend(39)).toBe(false);
    expect(throttle.shouldSend(TOUCH_MOVE_INTERVAL_MS)).toBe(true);
    expect(throttle.shouldSend(TOUCH_MOVE_INTERVAL_MS * 2)).toBe(true);
  });

  it("allows a new gesture immediately after reset", () => {
    const throttle = new TouchMoveThrottle();
    throttle.shouldSend(100);
    throttle.reset();

    expect(throttle.shouldSend(101)).toBe(true);
  });
});
