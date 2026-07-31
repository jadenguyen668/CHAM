import type {
  CreateRoomPayload,
  JoinRoomPayload,
  LeaveRoomPayload,
  NetworkPing,
  NetworkPong,
  RemoteTouchEvent,
  RoomPresence,
  TouchPayload,
} from "./schemas.js";

export type RoomErrorCode =
  | "ALREADY_IN_ROOM"
  | "INVALID_PAYLOAD"
  | "NOT_IN_ROOM"
  | "RATE_LIMITED"
  | "ROOM_FULL"
  | "ROOM_NOT_FOUND";

export interface RoomSuccess {
  ok: true;
  roomCode: string;
  participantCount: number;
}

export interface RoomFailure {
  ok: false;
  error: {
    code: RoomErrorCode;
    message: string;
  };
}

export type RoomResponse = RoomSuccess | RoomFailure;
export type RoomResponseCallback = (response: RoomResponse) => void;

export interface ClientToServerEvents {
  "room:create": (
    payload: CreateRoomPayload,
    acknowledge: RoomResponseCallback,
  ) => void;
  "room:join": (
    payload: JoinRoomPayload,
    acknowledge: RoomResponseCallback,
  ) => void;
  "room:leave": (
    payload: LeaveRoomPayload,
    acknowledge: RoomResponseCallback,
  ) => void;
  "touch:start": (payload: TouchPayload) => void;
  "touch:move": (payload: TouchPayload) => void;
  "touch:end": (payload: TouchPayload) => void;
  "network:ping": (
    payload: NetworkPing,
    acknowledge: (response: NetworkPong) => void,
  ) => void;
}

export interface ServerToClientEvents {
  "room:presence": (presence: RoomPresence) => void;
  "room:expired": () => void;
  "touch:start": (event: RemoteTouchEvent) => void;
  "touch:move": (event: RemoteTouchEvent) => void;
  "touch:end": (event: RemoteTouchEvent) => void;
}

export type TouchPhase = "start" | "move" | "end";

export type InterServerEvents = Record<never, never>;

export interface SocketData {
  roomCode?: string;
}
