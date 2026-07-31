import { describe, expect, it } from "vitest";

import { deformationFalloff } from "../src/game/deformation";

describe("deformation falloff", () => {
  it("is strongest at the touch position", () => {
    expect(deformationFalloff(0, 100)).toBe(1);
  });

  it("falls off smoothly with distance", () => {
    expect(deformationFalloff(50, 100)).toBeCloseTo(0.25);
    expect(deformationFalloff(25, 100)).toBeGreaterThan(
      deformationFalloff(75, 100),
    );
  });

  it("is zero outside the influence radius", () => {
    expect(deformationFalloff(100, 100)).toBe(0);
    expect(deformationFalloff(120, 100)).toBe(0);
  });

  it("handles an invalid radius safely", () => {
    expect(deformationFalloff(0, 0)).toBe(0);
  });
});
