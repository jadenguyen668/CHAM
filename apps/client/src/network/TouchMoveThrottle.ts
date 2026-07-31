export const TOUCH_MOVE_INTERVAL_MS = 1_000 / 25;

export class TouchMoveThrottle {
  #lastSentAt = Number.NEGATIVE_INFINITY;

  shouldSend(nowMs: number): boolean {
    if (nowMs - this.#lastSentAt < TOUCH_MOVE_INTERVAL_MS) {
      return false;
    }

    this.#lastSentAt = nowMs;
    return true;
  }

  reset(): void {
    this.#lastSentAt = Number.NEGATIVE_INFINITY;
  }
}
