# Test plan

## PHASE 0 automation

- lint all TypeScript and configuration files;
- typecheck every workspace package in strict mode;
- verify the shared product constant;
- verify `GET /health` returns HTTP 200 and the expected JSON;
- build shared, client, and server packages.

## PHASE 1 automation

- normalize and clamp pointer coordinates;
- verify deformation falloff at the touch point, midpoint, and radius boundary;
- verify the model uses 48 finite perimeter points;
- verify spring recovery after deformation;
- stress rapid repeated deformation and assert bounded, finite geometry.

## PHASE 2 automation

- map low, medium, and high intensities to three sound samples;
- verify stronger touches produce louder feedback;
- bound randomized playback pitch;
- clamp invalid intensity values;
- map intensity to short haptic pulse durations.

## PHASE 3 automation

- validate strict room payloads and six-character room codes;
- create a room and report one participant;
- join a second client and update presence;
- reject malformed and unknown room codes;
- reject the ninth participant;
- decrease presence on explicit leave and unexpected disconnect;
- delete the room after its final participant disconnects;
- rate-limit repeated room actions per client.

## PHASE 4 automation

- validate normalized coordinates, intensity, duration, and strict payload
  shape;
- reject a client-supplied sender identity;
- broadcast touch start, move, and end to other room members;
- confirm the sender receives no echoed touch event;
- drop malformed touch payloads;
- rate-limit touch spam per socket;
- throttle client move events to at most 25 per second.

## PHASE 5 automation

- accept ordered start/move/end gestures;
- reject duplicate IDs, stale timestamps, decreasing sequences, and movement
  after an ended gesture;
- clear gesture/filter/interpolation state on disconnect or reconnect;
- interpolate remote movement between accepted targets;
- validate and acknowledge network ping events;
- verify duplicate, stale, and out-of-order events are not broadcast.

## PHASE 6 automation

- persist and safely recover sound/haptic preferences;
- pause background work once and resume once per visibility transition;
- clean up visibility listeners;
- return the blob without oscillation under reduced motion;
- snap remote targets when reduced motion is requested.

## PHASE 7 automation

- parse bounded environment settings and reject unsafe numeric values;
- expose health/readiness responses with safe headers and bodies;
- reject connections above capacity and browser origins outside the allowlist;
- disconnect clients whose packet exceeds the payload limit;
- refresh active rooms, expire inactive rooms, and clear client room state;
- ensure client-facing fatal errors never expose exception text.

## PHASE 8 automation

- build the production client, server, and shared package;
- serve the static client and Socket.IO server from one origin;
- preserve SPA fallback while rejecting missing static assets;
- accept same-origin production WebSocket requests without widening CORS;
- verify `/health` and `/ready`;
- create/join a room and relay a touch between two clients;
- open multiple rooms with exactly eight connected participants each;
- stop the temporary production server gracefully after the checks.

Run:

```bash
pnpm build
pnpm production:check
```

## Manual PHASE 8 check

1. Deploy the Dockerfile and copy its public HTTPS URL.
2. Run `PUBLIC_URL=https://... pnpm smoke` and `pnpm load:test`.
3. Create a room on laptop Wi-Fi; join on a phone using mobile data.
4. Touch in both directions and verify presence/realtime response.
5. Confirm HTTPS, WSS, `/health`, `/ready`, and no browser CORS errors.
6. Restart or redeploy the service and confirm it returns to ready state.
7. Exercise provider rollback to the last known-good image if a check fails.

## Manual PHASE 7 check

1. Open `/health` and `/ready`; both should return a small JSON success body.
2. Confirm the client shows PHASE 7 and can still create/join a room.
3. Stop the development process with Ctrl+C and confirm it exits without a
   stack trace.
4. Restart `pnpm dev`, reload the client, and confirm normal reconnection.

## Planned end-to-end coverage

Playwright will be introduced when a browser workflow exists. The critical
flow is: create room, join from a second browser, exchange touches, observe
presence after disconnect, reconnect, and verify that stale movement is not
replayed.

## Manual PHASE 0 check

1. Run the client and confirm the placeholder is readable on desktop and a
   narrow mobile viewport.
2. Open `/health` on the server and confirm the JSON response.
3. Confirm an unknown server path returns HTTP 404.

## Manual PHASE 4 check

1. Open two browser tabs and join both to the same room.
2. Drag the soft object in tab A and confirm tab B deforms.
3. Drag the soft object in tab B and confirm tab A deforms.
4. Confirm each sender deforms once locally rather than receiving an echo.

## Manual PHASE 5 check

1. Open Debug and confirm Ping shows a millisecond value while connected.
2. Join two tabs to one room and drag quickly; remote motion should remain
   smooth without repeated jumps.
3. Stop the server: the interface must show Offline or Reconnecting, room
   membership clears, and local touch still works.
4. Restart the server: wait for Connected, explicitly rejoin a room, and
   confirm no old movement is replayed.

## Manual PHASE 6 check

1. Check portrait and landscape layouts without clipped room/settings controls.
2. Toggle sound/haptics, refresh, and confirm the choices remain.
3. Join a room, rotate the device, and confirm membership remains connected.
4. Background and restore the page; it must not crash, replay stale movement,
   play hidden audio, or vibrate while hidden.
5. Enable the operating system's reduced-motion setting and confirm reconnect
   pulsing and blob oscillation are reduced.

## Manual device matrix for MVP

- iPhone Safari;
- Android Chrome;
- desktop Chrome;
- portrait and landscape;
- background and resume;
- weak network;
- devices with and without vibration support.
