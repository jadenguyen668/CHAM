import {
  type ClientToServerEvents,
  type NetworkPong,
  type RemoteTouchEvent,
  type RoomPresence,
  type RoomResponse,
  type ServerToClientEvents,
  type TouchPoint,
  type TouchPhase,
} from "@cham/shared";
import { io, type Socket } from "socket.io-client";

import { TouchMoveThrottle } from "./TouchMoveThrottle";
import { RemoteEventFilter } from "./RemoteEventFilter";

export type ConnectionState =
  "connected" | "connecting" | "reconnecting" | "offline";

export type NetworkMetrics = {
  pingMs: number | null;
  droppedEvents: number;
};

export interface RoomClientCallbacks {
  onConnectionChange: (state: ConnectionState) => void;
  onPresence: (presence: RoomPresence) => void;
  onRemoteTouch: (phase: TouchPhase, event: RemoteTouchEvent) => void;
  onRemoteReset: () => void;
  onMetrics: (metrics: NetworkMetrics) => void;
  onRoomExpired: () => void;
}

const REQUEST_TIMEOUT_MS = 5_000;
const PING_INTERVAL_MS = 2_500;

const resolveServerUrl = (): string => {
  const configuredUrl = import.meta.env.VITE_SERVER_URL?.trim();
  if (configuredUrl) {
    return configuredUrl;
  }

  return import.meta.env.DEV
    ? `${window.location.protocol}//${window.location.hostname}:3000`
    : window.location.origin;
};

export class RoomClient {
  readonly #socket: Socket<ServerToClientEvents, ClientToServerEvents>;
  readonly #moveThrottle = new TouchMoveThrottle();
  readonly #remoteFilter = new RemoteEventFilter();
  readonly #callbacks: RoomClientCallbacks;
  #roomActive = false;
  #gestureId: string | undefined;
  #sequence = 0;
  #droppedEvents = 0;
  #pingMs: number | null = null;

  constructor(callbacks: RoomClientCallbacks) {
    this.#callbacks = callbacks;
    this.#socket = io(resolveServerUrl());

    callbacks.onConnectionChange("connecting");
    this.#socket.on("connect", () => callbacks.onConnectionChange("connected"));
    this.#socket.on("disconnect", () => {
      this.#resetNetworkSession();
      callbacks.onConnectionChange(
        navigator.onLine && this.#socket.active ? "reconnecting" : "offline",
      );
    });
    this.#socket.on("connect_error", () => {
      callbacks.onConnectionChange(
        navigator.onLine && this.#socket.active ? "reconnecting" : "offline",
      );
    });
    this.#socket.io.on("reconnect_attempt", () =>
      callbacks.onConnectionChange("reconnecting"),
    );
    this.#socket.on("room:presence", callbacks.onPresence);
    this.#socket.on("room:expired", () => {
      this.#roomActive = false;
      this.#clearGesture();
      this.#remoteFilter.clear();
      callbacks.onRemoteReset();
      callbacks.onRoomExpired();
    });
    this.#socket.on("touch:start", (event) =>
      this.#receiveRemoteTouch("start", event),
    );
    this.#socket.on("touch:move", (event) =>
      this.#receiveRemoteTouch("move", event),
    );
    this.#socket.on("touch:end", (event) =>
      this.#receiveRemoteTouch("end", event),
    );
    window.addEventListener("offline", () => {
      this.#resetNetworkSession();
      callbacks.onConnectionChange("offline");
    });
    window.addEventListener("online", () => {
      if (!this.#socket.connected) {
        callbacks.onConnectionChange("reconnecting");
      }
    });
    window.setInterval(() => this.#measurePing(), PING_INTERVAL_MS);
  }

  async createRoom(): Promise<RoomResponse> {
    const response = await this.#request((acknowledge) =>
      this.#socket.emit("room:create", {}, acknowledge),
    );
    this.#roomActive = response.ok;
    return response;
  }

  async joinRoom(roomCode: string): Promise<RoomResponse> {
    const response = await this.#request((acknowledge) =>
      this.#socket.emit("room:join", { roomCode }, acknowledge),
    );
    this.#roomActive = response.ok;
    return response;
  }

  async leaveRoom(): Promise<RoomResponse> {
    const response = await this.#request((acknowledge) =>
      this.#socket.emit("room:leave", {}, acknowledge),
    );
    if (response.ok) {
      this.#roomActive = false;
      this.#moveThrottle.reset();
    }
    return response;
  }

  sendTouchStart(payload: TouchPoint): void {
    if (!this.#canSendTouch()) {
      this.#dropEvent();
      return;
    }

    this.#moveThrottle.reset();
    this.#gestureId = createId();
    this.#sequence = 0;
    this.#socket.emit("touch:start", this.#withMetadata(payload));
  }

  sendTouchMove(payload: TouchPoint, nowMs: number): void {
    if (
      !this.#canSendTouch() ||
      !this.#gestureId ||
      !this.#moveThrottle.shouldSend(nowMs)
    ) {
      this.#dropEvent();
      return;
    }

    this.#sequence += 1;
    this.#socket.volatile.emit("touch:move", this.#withMetadata(payload));
  }

  sendTouchEnd(payload: TouchPoint): void {
    if (!this.#canSendTouch() || !this.#gestureId) {
      this.#dropEvent();
      this.#clearGesture();
      return;
    }

    this.#sequence += 1;
    this.#socket.emit("touch:end", this.#withMetadata(payload));
    this.#clearGesture();
  }

  #canSendTouch(): boolean {
    return this.#roomActive && this.#socket.connected;
  }

  #withMetadata(payload: TouchPoint) {
    return {
      ...payload,
      eventId: createId(),
      gestureId: this.#gestureId ?? createId(),
      sequence: this.#sequence,
      sentAtMs: Date.now(),
    };
  }

  #receiveRemoteTouch(phase: TouchPhase, event: RemoteTouchEvent): void {
    if (!this.#remoteFilter.accept(phase, event, Date.now())) {
      this.#dropEvent();
      return;
    }
    this.#callbacks.onRemoteTouch(phase, event);
  }

  #measurePing(): void {
    if (!this.#socket.connected) {
      this.#pingMs = null;
      this.#emitMetrics();
      return;
    }
    const sentAtMs = Date.now();
    this.#socket.emit(
      "network:ping",
      { pingId: createId(), sentAtMs },
      (_response: NetworkPong) => {
        void _response;
        this.#pingMs = Date.now() - sentAtMs;
        this.#emitMetrics();
      },
    );
  }

  #dropEvent(): void {
    this.#droppedEvents += 1;
    this.#emitMetrics();
  }

  #emitMetrics(): void {
    this.#callbacks.onMetrics({
      pingMs: this.#pingMs,
      droppedEvents: this.#droppedEvents,
    });
  }

  #clearGesture(): void {
    this.#gestureId = undefined;
    this.#sequence = 0;
    this.#moveThrottle.reset();
  }

  #resetNetworkSession(): void {
    this.#roomActive = false;
    this.#clearGesture();
    this.#remoteFilter.clear();
    this.#pingMs = null;
    this.#callbacks.onRemoteReset();
    this.#emitMetrics();
  }

  #request(
    emit: (acknowledge: (response: RoomResponse) => void) => void,
  ): Promise<RoomResponse> {
    return new Promise((resolve) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({
            ok: false,
            error: {
              code: "RATE_LIMITED",
              message: "Máy chủ không phản hồi. Vui lòng thử lại.",
            },
          });
        }
      }, REQUEST_TIMEOUT_MS);

      emit((response) => {
        if (settled) {
          return;
        }

        settled = true;
        window.clearTimeout(timeout);
        resolve(response);
      });
    });
  }
}

const createId = (): string => {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
};
