import { describe, expect, it } from "vitest";

import {
  SAFE_CLIENT_ERROR_MESSAGE,
  toSafeClientErrorMessage,
} from "../src/clientError";

describe("client error messages", () => {
  it("never exposes stack traces or internal exception text", () => {
    const internal = new Error("SECRET_TOKEN at C:\\internal\\server.ts:42");
    expect(toSafeClientErrorMessage(internal)).toBe(SAFE_CLIENT_ERROR_MESSAGE);
    expect(toSafeClientErrorMessage(internal)).not.toContain("SECRET_TOKEN");
  });
});
