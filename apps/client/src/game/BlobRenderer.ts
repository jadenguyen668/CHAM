import Phaser from "phaser";

import type { BlobModel, BlobPoint } from "./BlobModel";

const SUBDIVISIONS = 4;

export class BlobRenderer {
  private readonly shadowGraphics: Phaser.GameObjects.Graphics;
  private readonly blobGraphics: Phaser.GameObjects.Graphics;
  private readonly detailGraphics: Phaser.GameObjects.Graphics;
  private readonly smoothPoints: Phaser.Geom.Point[];

  constructor(scene: Phaser.Scene, pointCount = 48) {
    this.shadowGraphics = scene.add.graphics().setPosition(0, 14);
    this.blobGraphics = scene.add.graphics();
    this.detailGraphics = scene.add.graphics();
    this.smoothPoints = Array.from(
      { length: pointCount * SUBDIVISIONS },
      () => new Phaser.Geom.Point(),
    );
  }

  render(model: BlobModel, debugEnabled: boolean): void {
    this.updateSmoothPoints(model.points);
    this.shadowGraphics.clear();
    this.blobGraphics.clear();
    this.detailGraphics.clear();

    this.shadowGraphics.fillStyle(0x4f1935, 0.11);
    this.shadowGraphics.fillPoints(this.smoothPoints, true, true);

    this.blobGraphics.fillStyle(0xff6d8d, 1);
    this.blobGraphics.fillPoints(this.smoothPoints, true, true);
    this.blobGraphics.lineStyle(2, 0x7f294d, 0.18);
    this.blobGraphics.strokePoints(this.smoothPoints, true, true);

    this.detailGraphics.fillStyle(0xffffff, 0.16);
    this.detailGraphics.fillEllipse(
      model.centerX - model.radius * 0.27,
      model.centerY - model.radius * 0.31,
      model.radius * 0.29,
      model.radius * 0.18,
    );

    if (debugEnabled) {
      this.detailGraphics.fillStyle(0x3b173f, 0.8);
      for (const point of model.points) {
        this.detailGraphics.fillCircle(point.x, point.y, 2.5);
      }
    }
  }

  destroy(): void {
    this.shadowGraphics.destroy();
    this.blobGraphics.destroy();
    this.detailGraphics.destroy();
  }

  private updateSmoothPoints(points: BlobPoint[]): void {
    const count = points.length;
    let outputIndex = 0;

    for (let index = 0; index < count; index += 1) {
      const point0 = points[(index - 1 + count) % count];
      const point1 = points[index];
      const point2 = points[(index + 1) % count];
      const point3 = points[(index + 2) % count];

      if (!point0 || !point1 || !point2 || !point3) {
        continue;
      }

      for (let step = 0; step < SUBDIVISIONS; step += 1) {
        const target = this.smoothPoints[outputIndex];
        if (!target) {
          continue;
        }

        const t = step / SUBDIVISIONS;
        const tSquared = t * t;
        const tCubed = tSquared * t;

        target.x =
          0.5 *
          (2 * point1.x +
            (-point0.x + point2.x) * t +
            (2 * point0.x - 5 * point1.x + 4 * point2.x - point3.x) * tSquared +
            (-point0.x + 3 * point1.x - 3 * point2.x + point3.x) * tCubed);
        target.y =
          0.5 *
          (2 * point1.y +
            (-point0.y + point2.y) * t +
            (2 * point0.y - 5 * point1.y + 4 * point2.y - point3.y) * tSquared +
            (-point0.y + 3 * point1.y - 3 * point2.y + point3.y) * tCubed);
        outputIndex += 1;
      }
    }
  }
}
