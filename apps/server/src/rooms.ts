import { randomInt } from "node:crypto";

import { MAX_ROOM_PARTICIPANTS, ROOM_CODE_LENGTH } from "@cham/shared";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_CODE_GENERATION_ATTEMPTS = 100;
const DEFAULT_ROOM_TTL_MS = 30 * 60_000;

export type RoomCodeGenerator = () => string;

export interface LeaveResult {
  roomCode: string;
  participantCount: number;
  deleted: boolean;
}

type Room = {
  participants: Set<string>;
  expiresAtMs: number;
};

export class RoomRegistry {
  readonly #rooms = new Map<string, Room>();
  readonly #generateCode: RoomCodeGenerator;
  readonly #ttlMs: number;

  constructor(
    generateCode: RoomCodeGenerator = generateRoomCode,
    ttlMs = DEFAULT_ROOM_TTL_MS,
  ) {
    this.#generateCode = generateCode;
    this.#ttlMs = ttlMs;
  }

  get roomCount(): number {
    return this.#rooms.size;
  }

  create(socketId: string, nowMs = Date.now()): string {
    for (
      let attempt = 0;
      attempt < MAX_CODE_GENERATION_ATTEMPTS;
      attempt += 1
    ) {
      const roomCode = this.#generateCode();
      if (!this.#rooms.has(roomCode)) {
        this.#rooms.set(roomCode, {
          participants: new Set([socketId]),
          expiresAtMs: nowMs + this.#ttlMs,
        });
        return roomCode;
      }
    }

    throw new Error("Unable to generate a unique room code.");
  }

  join(
    roomCode: string,
    socketId: string,
    nowMs = Date.now(),
  ): number | undefined {
    const room = this.#rooms.get(roomCode);
    if (!room || room.participants.size >= MAX_ROOM_PARTICIPANTS) {
      return undefined;
    }

    room.participants.add(socketId);
    room.expiresAtMs = nowMs + this.#ttlMs;
    return room.participants.size;
  }

  refresh(roomCode: string, nowMs = Date.now()): void {
    const room = this.#rooms.get(roomCode);
    if (room) {
      room.expiresAtMs = nowMs + this.#ttlMs;
    }
  }

  expire(nowMs = Date.now()): string[] {
    const expired: string[] = [];
    for (const [roomCode, room] of this.#rooms) {
      if (room.expiresAtMs <= nowMs) {
        this.#rooms.delete(roomCode);
        expired.push(roomCode);
      }
    }
    return expired;
  }

  leave(socketId: string, roomCode: string): LeaveResult | undefined {
    const room = this.#rooms.get(roomCode);
    if (!room || !room.participants.delete(socketId)) {
      return undefined;
    }

    if (room.participants.size === 0) {
      this.#rooms.delete(roomCode);
      return { roomCode, participantCount: 0, deleted: true };
    }

    return {
      roomCode,
      participantCount: room.participants.size,
      deleted: false,
    };
  }

  has(roomCode: string): boolean {
    return this.#rooms.has(roomCode);
  }

  isFull(roomCode: string): boolean {
    return (
      (this.#rooms.get(roomCode)?.participants.size ?? 0) >=
      MAX_ROOM_PARTICIPANTS
    );
  }

  participantCount(roomCode: string): number {
    return this.#rooms.get(roomCode)?.participants.size ?? 0;
  }
}

export const generateRoomCode = (): string =>
  Array.from({ length: ROOM_CODE_LENGTH }, () =>
    ROOM_CODE_ALPHABET.charAt(randomInt(ROOM_CODE_ALPHABET.length)),
  ).join("");
