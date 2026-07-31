import type { RemoteTouchEvent, TouchPhase } from "@cham/shared";

type RemoteTouch = {
  x: number;
  y: number;
  intensity: number;
  targetX: number;
  targetY: number;
  targetIntensity: number;
};

export class RemoteTouchInterpolator {
  readonly #touches = new Map<string, RemoteTouch>();

  push(phase: TouchPhase, event: RemoteTouchEvent): void {
    const key = `${event.senderId}:${event.gestureId}`;
    if (phase === "end") {
      this.#touches.delete(key);
      return;
    }

    const current = this.#touches.get(key);
    if (!current || phase === "start") {
      this.#touches.set(key, {
        x: event.x,
        y: event.y,
        intensity: event.intensity,
        targetX: event.x,
        targetY: event.y,
        targetIntensity: event.intensity,
      });
      return;
    }

    current.targetX = event.x;
    current.targetY = event.y;
    current.targetIntensity = event.intensity;
  }

  update(deltaMs: number, reducedMotion = false): void {
    const blend = reducedMotion ? 1 : 1 - Math.exp(-Math.max(0, deltaMs) / 60);
    for (const touch of this.#touches.values()) {
      touch.x += (touch.targetX - touch.x) * blend;
      touch.y += (touch.targetY - touch.y) * blend;
      touch.intensity += (touch.targetIntensity - touch.intensity) * blend;
    }
  }

  forEach(callback: (x: number, y: number, intensity: number) => void): void {
    for (const touch of this.#touches.values()) {
      callback(touch.x, touch.y, touch.intensity);
    }
  }

  clear(): void {
    this.#touches.clear();
  }
}
