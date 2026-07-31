import type { RemoteTouchEvent, TouchPhase, TouchPoint } from "@cham/shared";
import Phaser from "phaser";

import { BlobModel } from "./BlobModel";
import { BlobRenderer } from "./BlobRenderer";
import { denormalizeCoordinates, normalizeCoordinates } from "./coordinates";
import { RemoteTouchInterpolator } from "./RemoteTouchInterpolator";

export type DebugSnapshot = {
  fps: number;
  pointerX: number;
  pointerY: number;
  affectedPointCount: number;
};

type DebugListener = (snapshot: DebugSnapshot) => void;

export type SensoryInteraction = {
  intensity: number;
  continuous: boolean;
};

type SensoryListener = (interaction: SensoryInteraction) => void;

export type LocalTouchInteraction = {
  phase: TouchPhase;
  payload: TouchPoint;
  occurredAtMs: number;
};

type TouchListener = (interaction: LocalTouchInteraction) => void;

export class BlobScene extends Phaser.Scene {
  private readonly model = new BlobModel();
  private readonly remoteTouches = new RemoteTouchInterpolator();
  private readonly onDebugUpdate: DebugListener;
  private readonly onSensoryInteraction: SensoryListener;
  private readonly onTouchInteraction: TouchListener;

  private blobRenderer?: BlobRenderer;
  private debugEnabled = false;
  private affectedPointCount = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastPointerTime = 0;
  private gestureStartedAt = 0;
  private lastIntensity = 0;
  private localTouchActive = false;
  private lastDebugUpdate = 0;
  private reducedMotion = false;

  constructor(
    onDebugUpdate: DebugListener,
    onSensoryInteraction: SensoryListener,
    onTouchInteraction: TouchListener,
  ) {
    super("blob");
    this.onDebugUpdate = onDebugUpdate;
    this.onSensoryInteraction = onSensoryInteraction;
    this.onTouchInteraction = onTouchInteraction;
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#f6eee5");
    this.model.setLayout(this.scale.width, this.scale.height);
    this.blobRenderer = new BlobRenderer(this);

    this.input.on("pointerdown", this.handlePointerDown, this);
    this.input.on("pointermove", this.handlePointerMove, this);
    this.input.on("pointerup", this.handlePointerUp, this);
    this.input.on("pointerupoutside", this.handlePointerUp, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    this.input.manager.canvas.style.touchAction = "none";
  }

  override update(time: number, delta: number): void {
    this.remoteTouches.update(delta, this.reducedMotion);
    this.remoteTouches.forEach((x, y, intensity) => {
      const point = denormalizeCoordinates(
        { x, y },
        {
          x: 0,
          y: 0,
          width: this.scale.width,
          height: this.scale.height,
        },
      );
      this.affectedPointCount = this.model.deform(
        point.x,
        point.y,
        intensity * Math.min(1, delta / 40),
      );
    });
    this.model.update(delta, this.reducedMotion);
    this.blobRenderer?.render(this.model, this.debugEnabled);

    if (this.debugEnabled && time - this.lastDebugUpdate >= 100) {
      const pointer = this.input.activePointer;
      const normalized = normalizeCoordinates(pointer.x, pointer.y, {
        x: 0,
        y: 0,
        width: this.scale.width,
        height: this.scale.height,
      });

      this.onDebugUpdate({
        fps: Math.round(this.game.loop.actualFps),
        pointerX: normalized.x,
        pointerY: normalized.y,
        affectedPointCount: this.affectedPointCount,
      });
      this.lastDebugUpdate = time;
    }
  }

  setDebugEnabled(enabled: boolean): void {
    this.debugEnabled = enabled;
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  handlePageHidden(): void {
    if (this.localTouchActive) {
      const pointer = this.input.activePointer;
      const occurredAtMs = performance.now();
      this.onTouchInteraction({
        phase: "end",
        payload: this.createTouchPayload(
          pointer,
          this.lastIntensity,
          Math.max(0, occurredAtMs - this.gestureStartedAt),
        ),
        occurredAtMs,
      });
    }
    this.localTouchActive = false;
    this.affectedPointCount = 0;
    this.remoteTouches.clear();
  }

  handlePageVisible(): void {
    this.lastPointerTime = performance.now();
    this.remoteTouches.clear();
  }

  queueRemoteTouch(phase: TouchPhase, event: RemoteTouchEvent): void {
    this.remoteTouches.push(phase, event);
  }

  clearRemoteTouches(): void {
    this.remoteTouches.clear();
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    const intensity = this.getPointerIntensity(pointer, 0.68);
    const occurredAtMs = pointer.event.timeStamp;
    this.lastPointerX = pointer.x;
    this.lastPointerY = pointer.y;
    this.lastPointerTime = occurredAtMs;
    this.gestureStartedAt = occurredAtMs;
    this.lastIntensity = intensity;
    this.affectedPointCount = this.model.deform(
      pointer.x,
      pointer.y,
      intensity,
    );

    if (this.affectedPointCount > 0) {
      this.localTouchActive = true;
      this.onSensoryInteraction({ intensity, continuous: false });
      this.onTouchInteraction({
        phase: "start",
        payload: this.createTouchPayload(pointer, intensity, 0),
        occurredAtMs,
      });
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!pointer.isDown) {
      return;
    }

    const elapsed = Math.max(1, pointer.event.timeStamp - this.lastPointerTime);
    const distance = Math.hypot(
      pointer.x - this.lastPointerX,
      pointer.y - this.lastPointerY,
    );
    const speed = distance / elapsed;
    const intensity = this.getPointerIntensity(
      pointer,
      Math.min(1, 0.48 + speed * 0.5),
    );

    this.affectedPointCount = this.model.deform(
      pointer.x,
      pointer.y,
      intensity,
    );
    this.lastPointerX = pointer.x;
    this.lastPointerY = pointer.y;
    this.lastPointerTime = pointer.event.timeStamp;
    this.lastIntensity = intensity;

    if (this.affectedPointCount > 0) {
      this.onSensoryInteraction({ intensity, continuous: true });
    }

    if (!this.localTouchActive && this.affectedPointCount > 0) {
      this.localTouchActive = true;
      this.gestureStartedAt = pointer.event.timeStamp;
      this.onTouchInteraction({
        phase: "start",
        payload: this.createTouchPayload(pointer, intensity, 0),
        occurredAtMs: pointer.event.timeStamp,
      });
      return;
    }

    if (this.localTouchActive) {
      this.onTouchInteraction({
        phase: "move",
        payload: this.createTouchPayload(
          pointer,
          intensity,
          pointer.event.timeStamp - this.gestureStartedAt,
        ),
        occurredAtMs: pointer.event.timeStamp,
      });
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.localTouchActive) {
      this.onTouchInteraction({
        phase: "end",
        payload: this.createTouchPayload(
          pointer,
          this.lastIntensity,
          pointer.event.timeStamp - this.gestureStartedAt,
        ),
        occurredAtMs: pointer.event.timeStamp,
      });
    }

    this.localTouchActive = false;
    this.affectedPointCount = 0;
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.model.setLayout(gameSize.width, gameSize.height);
  }

  private handleShutdown(): void {
    this.input.off("pointerdown", this.handlePointerDown, this);
    this.input.off("pointermove", this.handlePointerMove, this);
    this.input.off("pointerup", this.handlePointerUp, this);
    this.input.off("pointerupoutside", this.handlePointerUp, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.blobRenderer?.destroy();
  }

  private getPointerIntensity(
    pointer: Phaser.Input.Pointer,
    fallback: number,
  ): number {
    const event = pointer.event;
    if (
      "pressure" in event &&
      typeof event.pressure === "number" &&
      event.pressure > 0
    ) {
      return Math.min(1, Math.max(fallback, 0.3 + event.pressure * 0.7));
    }

    return fallback;
  }

  private createTouchPayload(
    pointer: Phaser.Input.Pointer,
    intensity: number,
    durationMs: number,
  ): TouchPoint {
    const normalized = normalizeCoordinates(pointer.x, pointer.y, {
      x: 0,
      y: 0,
      width: this.scale.width,
      height: this.scale.height,
    });

    return {
      x: normalized.x,
      y: normalized.y,
      intensity: Math.min(1, Math.max(0, intensity)),
      durationMs: Math.min(5_000, Math.max(0, durationMs)),
    };
  }
}
