import type { TouchPayload, TouchPhase } from "@cham/shared";

export const MAX_TOUCH_EVENT_AGE_MS = 1_500;
const MAX_FUTURE_CLOCK_SKEW_MS = 5_000;
const MAX_TRACKED_EVENTS = 256;
const MAX_TRACKED_GESTURES = 64;

type GestureState = {
  lastSequence: number;
  ended: boolean;
};

export class TouchEventGuard {
  readonly #eventIds = new Set<string>();
  readonly #gestures = new Map<string, GestureState>();
  #clockOffsetMs: number | undefined;

  accept(phase: TouchPhase, payload: TouchPayload, nowMs: number): boolean {
    if (this.#clockOffsetMs === undefined) {
      this.#clockOffsetMs = nowMs - payload.sentAtMs;
    }
    const adjustedSentAtMs = payload.sentAtMs + this.#clockOffsetMs;
    if (
      adjustedSentAtMs < nowMs - MAX_TOUCH_EVENT_AGE_MS ||
      adjustedSentAtMs > nowMs + MAX_FUTURE_CLOCK_SKEW_MS ||
      this.#eventIds.has(payload.eventId)
    ) {
      return false;
    }

    const gesture = this.#gestures.get(payload.gestureId);
    if (phase === "start") {
      if (payload.sequence !== 0 || gesture) {
        return false;
      }
      this.#rememberEvent(payload.eventId);
      this.#rememberGesture(payload.gestureId, {
        lastSequence: 0,
        ended: false,
      });
      return true;
    }

    if (!gesture || gesture.ended || payload.sequence <= gesture.lastSequence) {
      return false;
    }

    this.#rememberEvent(payload.eventId);
    gesture.lastSequence = payload.sequence;
    gesture.ended = phase === "end";
    return true;
  }

  #rememberEvent(eventId: string): void {
    this.#eventIds.add(eventId);
    if (this.#eventIds.size > MAX_TRACKED_EVENTS) {
      const oldest = this.#eventIds.values().next().value as string | undefined;
      if (oldest) {
        this.#eventIds.delete(oldest);
      }
    }
  }

  #rememberGesture(gestureId: string, state: GestureState): void {
    this.#gestures.set(gestureId, state);
    if (this.#gestures.size > MAX_TRACKED_GESTURES) {
      const oldest = this.#gestures.keys().next().value as string | undefined;
      if (oldest) {
        this.#gestures.delete(oldest);
      }
    }
  }
}
