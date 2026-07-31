# Technical specification

## Architecture

CHẠM uses a pnpm monorepo:

- a Vite, Phaser, and Socket.IO TypeScript client;
- a Node.js HTTP and Socket.IO TypeScript server;
- a shared package for typed contracts and Zod schemas.

The Socket.IO server is attached to the existing HTTP server on port `3000`.
Rooms use the default in-memory adapter and are intentionally not persisted.

## Type safety and validation

All packages inherit strict compiler rules from `tsconfig.base.json`.
`@cham/shared` exports client/server event maps, acknowledgement responses,
room constants, and strict Zod payload schemas. TypeScript event hints do not
replace runtime validation: the server validates every room payload before use.

The server derives membership from the Socket.IO socket. It does not accept a
client-provided participant count, socket identity, or room membership claim.

## Soft-object model

The browser renders a responsive Phaser canvas with a soft object made from 48
perimeter points. Pointer input deforms nearby points toward the center, while
spring force and damping return them to equilibrium.

Local deformation is applied before any network operation. When the client is
in a room, normalized touch start, move, and end events are sent to the server.
Remote movement targets are interpolated before being denormalized against the
receiving viewport and applied to its local `BlobModel`.

## Room model

- room codes: six uppercase letters or digits;
- maximum participants: eight connected sockets;
- create, join, leave, presence, and disconnect handling;
- fixed-window rate limiting per socket;
- automatic deletion when the final participant leaves;
- no authentication, persistence, matchmaking, chat, or AI.

Socket.IO rooms are server-only channels. CHẠM keeps a small registry alongside
the Socket.IO adapter so capacity and lifecycle rules are explicit and
testable.

## Realtime touch model

- start and end events use reliable delivery;
- move events use volatile delivery and a 40 ms minimum interval;
- the server validates all coordinates, intensity, duration, and object shape;
- sender identity comes only from `socket.id`;
- broadcasts target the sender's current room and exclude the sender;
- a per-socket touch limiter drops abusive traffic;
- event and gesture IDs suppress duplicates;
- timestamps and per-gesture sequences reject stale/out-of-order movement;
- remote movement is exponentially interpolated between accepted targets;
- outgoing touch data is never buffered while offline;
- disconnect clears active local/remote gestures and requires an explicit room
  rejoin, preventing stale movement replay;
- the interface distinguishes connecting, reconnecting, connected, and
  offline states while local touch remains immediate;
- debug metrics report round-trip ping and locally dropped events.

## Sensory feedback

PHASE 2 feedback remains local. Web Audio decodes three bundled WAV samples;
touch intensity controls sample, volume, and a small randomized pitch change.
Haptics use feature detection and throttling. Sound and haptic choices persist
in browser-local storage. Hidden tabs stop audio, vibration, active gestures,
and the Phaser render loop; visibility resume clears stale remote deformation
without forcing the user out of a still-connected room.

## Mobile and accessibility

- `viewport-fit=cover` and CSS safe-area environment variables protect controls
  on notched devices;
- portrait and short landscape layouts keep room controls reachable;
- interactive controls have at least 44 CSS pixels of height;
- room controls remain native keyboard-operable elements with visible focus;
- the game surface blocks unwanted selection, callouts, overscroll, and browser
  touch gestures;
- reduced-motion preference removes decorative pulsing, snaps remote
  interpolation, and returns the blob without spring oscillation.

## HTTP service

`GET /health` returns:

```json
{ "status": "ok" }
```

`GET /ready` returns `200` only while the process is ready to serve and returns
`503` during unavailable/shutdown state. Responses disable caching and MIME
sniffing. All other ordinary HTTP routes return `404`; Socket.IO manages its
own transport route.

## PHASE 7 public-test safeguards

- exact allowed origins are configured with `CORS_ORIGINS`; wildcard CORS is
  not used;
- Engine.IO rejects oversized packets and the namespace rejects connections
  above the configured capacity;
- independent fixed-window limits cover room actions, touch traffic, and
  debug pings;
- inactive in-memory rooms expire and connected participants receive a safe
  lifecycle event;
- JSON logs contain operational event names, counts, reasons, and timestamps,
  but never raw touch coordinates, IP addresses, room codes, or secrets;
- `SIGTERM` and `SIGINT` stop readiness, disconnect sockets, close the server,
  and use a bounded forced-close timer;
- global browser error handling displays one generic Vietnamese recovery
  message without stack traces or internal exception details.

## Configuration

Local defaults:

- client port: `5173`;
- server host: `0.0.0.0`;
- server port: `3000`.

The browser derives the server hostname from its current page and connects to
port `3000`. `VITE_SERVER_URL` can override the full server URL. No secret is
required in PHASE 7. Server operational limits are documented in
`.env.example`.
