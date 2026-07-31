# CHẠM

CHẠM is a mobile-first web experiment about feeling another person's presence
through a shared, soft object. The repository is currently implementing
**PHASE 8**: the production client and realtime server now share one deployable
Docker origin, with health checks, HTTPS/WSS assumptions, smoke/load scripts,
and rollback guidance. Public deployment acceptance is still pending a hosting
account and verified URL.

Persistence, replay/history, authentication, matchmaking, chat, and AI are
deliberately not implemented yet.

## Requirements

- Node.js 22 or newer
- pnpm 11

## Install

```bash
pnpm install
```

## Run locally

Start the client and server together:

```bash
pnpm dev
```

- Client: <http://localhost:5173>
- Server health: <http://localhost:3000/health>
- Server readiness: <http://localhost:3000/ready>
- Socket.IO server: <http://localhost:3000>

They can also be started separately:

```bash
pnpm dev:client
pnpm dev:server
```

`.env.example` documents the runtime variables to inject through the shell or
hosting platform when configuration needs to change.
The client derives the Socket.IO server from the current hostname and port
`3000`. Set `VITE_SERVER_URL` only when the server uses a different address.

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm production:check
```

`pnpm production:check` verifies the built client, health/readiness, realtime
room flow, and two simultaneous eight-person rooms.

## Public test

The prepared Render Free route is documented in `docs/DEPLOYMENT.md`. After a
public URL exists, verify it with:

```bash
PUBLIC_URL=https://your-service.example pnpm smoke
PUBLIC_URL=https://your-service.example pnpm load:test
```

Then create a room on a laptop using Wi-Fi and join from a phone using mobile
data. Both directions must update in realtime without CORS errors.

## Workspace

- `apps/client`: Vite, Phaser, and the Socket.IO browser client
- `apps/server`: Node.js HTTP and Socket.IO server
- `packages/shared`: event types, runtime schemas, and constants
- `docs`: product, architecture, event, testing, and deployment notes

## Dependencies

- `phaser`: responsive canvas, unified mouse/touch input, scene lifecycle, and
  rendering.
- `socket.io` and `socket.io-client`: typed realtime room connections with
  reconnect support.
- `zod`: strict runtime validation of every client room payload.
- `vitest`: unit and Socket.IO integration tests.

## Browser feedback limitations

- Audio starts only after the first touch or click because browsers restrict
  autoplay.
- Vibration support is not universal. The Rung control is disabled when
  `navigator.vibrate` is unavailable.
- Sound and haptic toggle choices are stored only in the current browser.
- A disconnected client leaves its current room. Automatic room rejoin and
  buffered touch replay are intentionally disabled.
- Touch movement is capped at 25 outgoing events per second and uses volatile
  delivery, so intermediate movement may be dropped on a weak connection.

## Active scope

PHASE 0 through PHASE 7 are accepted. PHASE 8 artifacts are implemented; its
public URL and two-network manual review remain open. Read `CHAM.md` and
`AGENTS.md` before starting a later phase.
