import { describe, expect, it } from "vitest";

import { BlobModel } from "../src/game/BlobModel";

describe("BlobModel", () => {
  it("uses 48 stable perimeter points", () => {
    const model = new BlobModel();
    model.setLayout(800, 600);

    expect(model.points).toHaveLength(48);
    expect(model.points.every((point) => Number.isFinite(point.x))).toBe(true);
  });

  it("returns toward equilibrium after deformation", () => {
    const model = new BlobModel();
    model.setLayout(800, 600);
    const point = model.points[0];

    if (!point) {
      throw new Error("Expected the blob to have a perimeter point.");
    }

    model.deform(model.centerX, model.centerY - model.radius, 1);
    const displacedDistance = Math.hypot(
      point.x - point.baseX,
      point.y - point.baseY,
    );

    for (let frame = 0; frame < 180; frame += 1) {
      model.update(16.6667);
    }

    const settledDistance = Math.hypot(
      point.x - point.baseX,
      point.y - point.baseY,
    );

    expect(displacedDistance).toBeGreaterThan(0);
    expect(settledDistance).toBeLessThan(displacedDistance);
  });

  it("stays finite under rapid repeated input", () => {
    const model = new BlobModel();
    model.setLayout(390, 844);

    for (let iteration = 0; iteration < 500; iteration += 1) {
      const angle = iteration * 0.31;
      model.deform(
        model.centerX + Math.cos(angle) * model.radius,
        model.centerY + Math.sin(angle) * model.radius,
        1,
      );
      model.update(4);
    }

    expect(
      model.points.every(
        (point) =>
          Number.isFinite(point.x) &&
          Number.isFinite(point.y) &&
          Math.hypot(point.x - point.baseX, point.y - point.baseY) <=
            model.radius * 0.321,
      ),
    ).toBe(true);
  });

  it("returns without oscillation when reduced motion is requested", () => {
    const model = new BlobModel();
    model.setLayout(390, 844);
    model.deform(model.centerX, model.centerY - model.radius, 1);
    model.update(80, true);

    expect(
      model.points.every(
        (point) =>
          point.x === point.baseX &&
          point.y === point.baseY &&
          point.velocityX === 0 &&
          point.velocityY === 0,
      ),
    ).toBe(true);
  });
});
