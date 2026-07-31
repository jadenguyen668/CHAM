import { describe, expect, it } from "vitest";

import {
  denormalizeCoordinates,
  normalizeCoordinates,
} from "../src/game/coordinates";

describe("coordinate normalization", () => {
  const bounds = { x: 10, y: 20, width: 200, height: 100 };

  it("normalizes a point inside the bounds", () => {
    expect(normalizeCoordinates(110, 70, bounds)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("clamps points outside the bounds", () => {
    expect(normalizeCoordinates(-20, 160, bounds)).toEqual({ x: 0, y: 1 });
  });

  it("round-trips a normalized point", () => {
    const normalized = { x: 0.25, y: 0.8 };
    const world = denormalizeCoordinates(normalized, bounds);

    expect(normalizeCoordinates(world.x, world.y, bounds)).toEqual(normalized);
  });

  it("handles empty bounds safely", () => {
    expect(
      normalizeCoordinates(10, 20, { x: 0, y: 0, width: 0, height: 0 }),
    ).toEqual({ x: 0, y: 0 });
  });
});
