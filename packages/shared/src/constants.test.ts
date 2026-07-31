import { describe, expect, it } from "vitest";

import {
  MAX_ROOM_PARTICIPANTS,
  PRODUCT_NAME,
  ROOM_CODE_LENGTH,
} from "./constants.js";

describe("shared constants", () => {
  it("exports product and room limits", () => {
    expect(PRODUCT_NAME).toBe("CHẠM");
    expect(ROOM_CODE_LENGTH).toBe(6);
    expect(MAX_ROOM_PARTICIPANTS).toBe(8);
  });
});
