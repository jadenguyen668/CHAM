const DEFAULT_PORT = 3000;

const parseInteger = (
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number => {
  const parsed = value === undefined ? Number.NaN : Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= minimum && parsed <= maximum
    ? parsed
    : fallback;
};

const parseOrigins = (value: string | undefined): string[] =>
  (value ?? "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => /^https?:\/\/[^/]+$/i.test(origin));

export type ServerConfig = {
  host: string;
  port: number;
  allowedOrigins: string[];
  maxPayloadBytes: number;
  maxConnections: number;
  roomTtlMs: number;
  shutdownGraceMs: number;
  staticDirectory: string | undefined;
};

export const parseServerConfig = (
  environment: Record<string, string | undefined>,
): ServerConfig => ({
  host: environment["SERVER_HOST"]?.trim() || "0.0.0.0",
  port: parseInteger(
    environment["SERVER_PORT"] ?? environment["PORT"],
    DEFAULT_PORT,
    1,
    65_535,
  ),
  allowedOrigins: parseOrigins(environment["CORS_ORIGINS"]),
  maxPayloadBytes: parseInteger(
    environment["MAX_PAYLOAD_BYTES"],
    16_384,
    1_024,
    1_000_000,
  ),
  maxConnections: parseInteger(environment["MAX_CONNECTIONS"], 200, 1, 10_000),
  roomTtlMs: parseInteger(
    environment["ROOM_TTL_MS"],
    30 * 60_000,
    10_000,
    24 * 60 * 60_000,
  ),
  shutdownGraceMs: parseInteger(
    environment["SHUTDOWN_GRACE_MS"],
    5_000,
    100,
    30_000,
  ),
  staticDirectory: environment["STATIC_DIR"]?.trim() || undefined,
});

export const config = parseServerConfig(process.env);
