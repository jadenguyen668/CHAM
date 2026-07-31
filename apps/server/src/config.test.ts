import { describe, expect, it } from "vitest";

import { parseServerConfig } from "./config.js";

describe("server configuration", () => {
  it("parses bounded environment configuration", () => {
    expect(
      parseServerConfig({
        SERVER_PORT: "4100",
        CORS_ORIGINS: "https://cham.example, invalid",
        MAX_PAYLOAD_BYTES: "8192",
        MAX_CONNECTIONS: "50",
        ROOM_TTL_MS: "60000",
        SHUTDOWN_GRACE_MS: "2000",
      }),
    ).toMatchObject({
      port: 4100,
      allowedOrigins: ["https://cham.example"],
      maxPayloadBytes: 8192,
      maxConnections: 50,
      roomTtlMs: 60_000,
      shutdownGraceMs: 2_000,
    });
  });

  it("falls back when numeric values are unsafe", () => {
    const parsed = parseServerConfig({
      SERVER_PORT: "99999",
      MAX_CONNECTIONS: "0",
      MAX_PAYLOAD_BYTES: "12",
    });
    expect(parsed.port).toBe(3000);
    expect(parsed.maxConnections).toBe(200);
    expect(parsed.maxPayloadBytes).toBe(16_384);
  });

  it("uses the hosting platform PORT when SERVER_PORT is absent", () => {
    expect(parseServerConfig({ PORT: "10000" }).port).toBe(10_000);
  });
});
