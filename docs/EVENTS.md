# Event contracts

## PHASE 3 room events

All names, payload types, acknowledgement responses, and Zod schemas are
exported by `@cham/shared`.

### Client to server

- `room:create` with an empty strict object;
- `room:join` with `{ roomCode }`;
- `room:leave` with an empty strict object.

Each event returns an acknowledgement. A success contains `roomCode` and
`participantCount`. A failure contains a stable error code and a Vietnamese
message for the interface.

### Server to client

- `room:presence` with `{ roomCode, participantCount }`.

Room codes contain six uppercase letters or digits. Each room accepts at most
eight sockets. The server owns room membership, handles disconnects, and
deletes empty rooms. Room actions are rate-limited per socket.

## PHASE 4 touch events

The following typed events are implemented:

- `touch:start`;
- `touch:move`;
- `touch:end`.

Each client payload contains normalized `x`, `y`, `intensity`, and
`durationMs`. Coordinates and intensity use the inclusive range `0..1`;
duration is bounded to `0..5000` milliseconds. Strict Zod validation rejects
extra properties, including a client-provided `senderId`.

The server adds `senderId` from the connected socket and broadcasts only to
other members of the same room. `touch:move` is throttled to at most 25 events
per second on the client and uses volatile delivery. Start and end remain
reliable. A separate server-side limiter drops touch spam.

## PHASE 5 delivery metadata

Every client touch also contains `eventId`, `gestureId`, `sequence`, and
`sentAtMs`. The server rejects duplicate IDs, events older than 1.5 seconds,
events without an active gesture, and non-increasing sequence numbers. It adds
`senderId` and `serverReceivedAtMs` before broadcasting.

`network:ping` accepts a validated `pingId` and `sentAtMs`, then acknowledges
with the server time. This powers the local debug display only; it is not
analytics. All per-connection ordering state is discarded on disconnect.

## PHASE 7 lifecycle

The server emits `room:expired` without a payload when an inactive room reaches
its configured TTL. Clients leave that room state and show a safe prompt to
create another. Socket connections are bounded globally, payload size is
bounded by Engine.IO, and room/touch/ping actions have independent limits.

## Privacy

Room membership is stored only in server memory. Raw touch paths are neither
logged nor persisted. Authentication, profiles, analytics, and persistent room
history remain outside the active phase.
