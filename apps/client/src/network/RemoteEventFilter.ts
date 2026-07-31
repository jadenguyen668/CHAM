import type { RemoteTouchEvent, TouchPhase } from "@cham/shared";

const MAX_REMOTE_EVENT_AGE_MS = 2_000;
const MAX_FUTURE_CLOCK_SKEW_MS = 5_000;
const MAX_TRACKED_EVENTS = 512;

type GestureState = {
  lastSequence: number;
  ended: boolean;
};

export class RemoteEventFilter {
  readonly #eventIds = new Set<string>();
  readonly #gestures = new Map<string, GestureState>();
  #serverClockOffsetMs: number | undefined;

  accept(phase: TouchPhase, event: RemoteTouchEvent, nowMs: number): boolean {
    if (this.#serverClockOffsetMs === undefined) {
      this.#serverClockOffsetMs = nowMs - event.serverReceivedAtMs;
    }
    const adjustedReceivedAtMs =
      event.serverReceivedAtMs + this.#serverClockOffsetMs;
    if (
      adjustedReceivedAtMs < nowMs - MAX_REMOTE_EVENT_AGE_MS ||
      adjustedReceivedAtMs > nowMs + MAX_FUTURE_CLOCK_SKEW_MS ||
      this.#eventIds.has(event.eventId)
    ) {
      return false;
    }

    const key = `${event.senderId}:${event.gestureId}`;
    const gesture = this.#gestures.get(key);
    if (phase === "start") {
      if (event.sequence !== 0 || gesture) {
        return false;
      }
      this.#rememberEvent(event.eventId);
      this.#gestures.set(key, { lastSequence: 0, ended: false });
      return true;
    }

    if (!gesture || gesture.ended || event.sequence <= gesture.lastSequence) {
      return false;
    }

    this.#rememberEvent(event.eventId);
    gesture.lastSequence = event.sequence;
    gesture.ended = phase === "end";
    return true;
  }

  clear(): void {
    this.#eventIds.clear();
    this.#gestures.clear();
    this.#serverClockOffsetMs = undefined;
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
}
