import { z } from "zod";

export const SCHEMA_PHASE = 5 as const;

export const roomCodeSchema = z
  .string()
  .regex(
    /^[A-Z0-9]{6}$/,
    "Room code must contain six uppercase letters or digits.",
  );

export const createRoomPayloadSchema = z.object({}).strict();

export const joinRoomPayloadSchema = z
  .object({
    roomCode: roomCodeSchema,
  })
  .strict();

export const leaveRoomPayloadSchema = z.object({}).strict();

export const roomPresenceSchema = z
  .object({
    roomCode: roomCodeSchema,
    participantCount: z.number().int().min(1).max(8),
  })
  .strict();

const normalizedCoordinateSchema = z.number().finite().min(0).max(1);

export const touchPointSchema = z
  .object({
    x: normalizedCoordinateSchema,
    y: normalizedCoordinateSchema,
    intensity: z.number().finite().min(0).max(1),
    durationMs: z.number().finite().min(0).max(5_000),
  })
  .strict();

const eventIdentifierSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,80}$/, "Invalid event identifier.");

export const touchPayloadSchema = touchPointSchema.extend({
  eventId: eventIdentifierSchema,
  gestureId: eventIdentifierSchema,
  sequence: z.number().int().min(0).max(10_000),
  sentAtMs: z.number().int().nonnegative(),
});

export const remoteTouchEventSchema = touchPayloadSchema.extend({
  senderId: z.string().min(1),
  serverReceivedAtMs: z.number().int().nonnegative(),
});

export const networkPingSchema = z
  .object({
    pingId: eventIdentifierSchema,
    sentAtMs: z.number().int().nonnegative(),
  })
  .strict();

export const networkPongSchema = networkPingSchema.extend({
  serverTimeMs: z.number().int().nonnegative(),
});

export type CreateRoomPayload = z.infer<typeof createRoomPayloadSchema>;
export type JoinRoomPayload = z.infer<typeof joinRoomPayloadSchema>;
export type LeaveRoomPayload = z.infer<typeof leaveRoomPayloadSchema>;
export type RoomPresence = z.infer<typeof roomPresenceSchema>;
export type TouchPoint = z.infer<typeof touchPointSchema>;
export type TouchPayload = z.infer<typeof touchPayloadSchema>;
export type RemoteTouchEvent = z.infer<typeof remoteTouchEventSchema>;
export type NetworkPing = z.infer<typeof networkPingSchema>;
export type NetworkPong = z.infer<typeof networkPongSchema>;
