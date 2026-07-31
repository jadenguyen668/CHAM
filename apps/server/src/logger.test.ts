import { afterEach, describe, expect, it, vi } from "vitest";

import { JsonLogger } from "./logger.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("JsonLogger", () => {
  it("emits one parseable structured record", () => {
    const output = vi.spyOn(console, "log").mockImplementation(() => undefined);
    new JsonLogger().log("warn", "connection_rejected", {
      reason: "capacity",
    });

    expect(output).toHaveBeenCalledTimes(1);
    const record = JSON.parse(String(output.mock.calls[0]?.[0])) as Record<
      string,
      unknown
    >;
    expect(record).toMatchObject({
      level: "warn",
      event: "connection_rejected",
      reason: "capacity",
    });
    expect(record["timestamp"]).toEqual(expect.any(String));
  });
});
