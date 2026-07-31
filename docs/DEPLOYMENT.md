# Deployment

## Status

PHASE 8 is deployment-ready locally. A public provider account and repository
connection are still required before the public URL and two-network acceptance
checks can be completed.

## Production topology

One Node container serves both the built client and Socket.IO server on one
origin. The hosting platform terminates TLS:

- browser page and health checks use `https://`;
- Socket.IO upgrades on the same origin and therefore uses `wss://`;
- same-origin browser connections are accepted automatically;
- `CORS_ORIGINS` is only needed for additional, separate client origins;
- rooms remain in memory and disappear when the instance restarts.

This avoids separate frontend/backend URLs and the most common CORS mismatch.

## Environment reference

| Variable            | Default            | Purpose                                                        |
| ------------------- | ------------------ | -------------------------------------------------------------- |
| `PORT`              | `3000`             | Standard hosting-platform port; `SERVER_PORT` takes priority   |
| `SERVER_HOST`       | `0.0.0.0`          | Listen on all container interfaces                             |
| `SERVER_PORT`       | unset              | Explicit port override                                         |
| `STATIC_DIR`        | unset              | Built client directory; container uses `/app/apps/client/dist` |
| `CORS_ORIGINS`      | local Vite origins | Comma-separated extra HTTPS origins                            |
| `MAX_PAYLOAD_BYTES` | `16384`            | Maximum Socket.IO packet size                                  |
| `MAX_CONNECTIONS`   | `200`              | Connection ceiling per instance                                |
| `ROOM_TTL_MS`       | `1800000`          | Inactive room lifetime                                         |
| `SHUTDOWN_GRACE_MS` | `5000`             | Graceful shutdown window                                       |

No secret is required for the current MVP. Future secrets must be entered in
the provider dashboard, never committed to the repository.

## Build and container

```bash
pnpm build
pnpm production:check
docker build -t cham:phase8 .
docker run --rm -p 3000:3000 cham:phase8
```

The local production check starts the built server on port `3100`, confirms
that the static client shares its origin, then runs health, room, realtime, and
two-room/eight-participant checks.

## Recommended public test: Render Free

`render.yaml` describes a free Docker web service in Singapore with `/ready`
as its health check. Render builds the root `Dockerfile`, provides managed
HTTPS, supports WebSockets, restarts an unhealthy service, and can roll back
recent deploys.

1. Put this repository in GitHub, GitLab, or Bitbucket.
2. Sign in to Render and choose **New > Blueprint**.
3. Connect the repository containing `render.yaml`.
4. Confirm the free service and deploy.
5. Copy the resulting `https://...onrender.com` URL.
6. Run:

   ```bash
   PUBLIC_URL=https://your-service.onrender.com pnpm smoke
   PUBLIC_URL=https://your-service.onrender.com pnpm load:test
   ```

Free Render services are suitable for this test, not production: they can sleep
after 15 minutes without inbound HTTP or WebSocket traffic and may take about a
minute to wake.

Official references:

- [Render Docker web services](https://render.com/docs/docker)
- [Render WebSockets](https://render.com/docs/websocket)
- [Render health checks](https://render.com/docs/health-checks)
- [Render Free limitations](https://render.com/docs/free)

## Alternatives

- **Fly.io:** deploys the same Dockerfile with `fly launch`/`fly deploy` and a
  remote builder. Review current billing before creating resources.
  [Official Dockerfile guide](https://fly.io/docs/languages-and-frameworks/dockerfile/)
- **Railway:** supports Docker deployments; its current Free plan includes a
  small monthly credit and the new-user trial is limited by time/credit.
  [Official pricing](https://docs.railway.com/pricing/plans)
- **Self-hosted VPS:** maximum control, but the owner must configure TLS,
  reverse proxy, monitoring, restart policy, firewall, and updates.

No paid provider is selected by this repository.

## Public acceptance

1. Open `/health` and `/ready`; both must return HTTP 200 JSON.
2. Confirm the browser address uses HTTPS and the Socket.IO transport uses WSS.
3. On a laptop Wi-Fi connection, create a room.
4. On a phone using mobile data, join the code.
5. Touch from both devices and verify realtime deformation and presence.
6. Check the browser console for CORS errors.
7. Restart/redeploy the service and confirm `/ready` recovers automatically.

## Rollback

Keep client and server in the same immutable image. If smoke or manual checks
fail, use the provider's rollback/redeploy control to restore the previous
known-good commit/image, then rerun `pnpm smoke`. No database rollback is
required because the MVP has no persistent server data.
