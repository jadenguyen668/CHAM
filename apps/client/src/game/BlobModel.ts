import { applyDeformation, type DeformablePoint } from "./deformation";

export type BlobPoint = DeformablePoint;

const POINT_COUNT = 48;
const SPRING_STRENGTH = 0.1;
const DAMPING = 0.8;
const MAX_FRAME_FACTOR = 2;

export class BlobModel {
  readonly points: BlobPoint[];

  centerX = 0;
  centerY = 0;
  radius = 120;

  constructor(pointCount = POINT_COUNT) {
    this.points = Array.from({ length: pointCount }, () => ({
      baseX: 0,
      baseY: 0,
      x: 0,
      y: 0,
      velocityX: 0,
      velocityY: 0,
    }));
  }

  setLayout(width: number, height: number): void {
    const previousCenterX = this.centerX;
    const previousCenterY = this.centerY;
    const previousRadius = this.radius;
    const initialized =
      this.points[0]?.baseX !== 0 || this.points[0]?.baseY !== 0;

    this.centerX = width / 2;
    this.centerY = height * 0.52;
    this.radius = Math.min(210, Math.max(88, Math.min(width, height) * 0.235));

    for (let index = 0; index < this.points.length; index += 1) {
      const point = this.points[index];
      if (!point) {
        continue;
      }

      const angle = (index / this.points.length) * Math.PI * 2 - Math.PI / 2;
      const baseX = this.centerX + Math.cos(angle) * this.radius;
      const baseY = this.centerY + Math.sin(angle) * this.radius;

      if (initialized && previousRadius > 0) {
        const scale = this.radius / previousRadius;
        point.x = this.centerX + (point.x - previousCenterX) * scale;
        point.y = this.centerY + (point.y - previousCenterY) * scale;
        point.velocityX *= scale;
        point.velocityY *= scale;
      } else {
        point.x = baseX;
        point.y = baseY;
      }

      point.baseX = baseX;
      point.baseY = baseY;
    }
  }

  deform(pointerX: number, pointerY: number, intensity: number): number {
    let directionX = pointerX - this.centerX;
    let directionY = pointerY - this.centerY;
    let distanceFromCenter = Math.hypot(directionX, directionY);

    if (distanceFromCenter > this.radius * 1.45) {
      return 0;
    }

    if (distanceFromCenter < 0.001) {
      directionX = 0;
      directionY = -1;
      distanceFromCenter = 1;
    }

    const surfaceX =
      this.centerX + (directionX / distanceFromCenter) * this.radius;
    const surfaceY =
      this.centerY + (directionY / distanceFromCenter) * this.radius;
    const safeIntensity = Math.min(1, Math.max(0, intensity));

    return applyDeformation(
      this.points,
      surfaceX,
      surfaceY,
      this.centerX,
      this.centerY,
      {
        influenceRadius: this.radius * 0.43,
        force: this.radius * 0.17 * safeIntensity,
        maxDisplacement: this.radius * 0.32,
      },
    );
  }

  update(deltaMs: number, reducedMotion = false): void {
    if (reducedMotion) {
      const blend = Math.min(1, Math.max(0, deltaMs) / 80);
      for (const point of this.points) {
        point.velocityX = 0;
        point.velocityY = 0;
        point.x += (point.baseX - point.x) * blend;
        point.y += (point.baseY - point.y) * blend;
      }
      return;
    }

    const frameFactor = Math.min(
      MAX_FRAME_FACTOR,
      Math.max(0, deltaMs / 16.6667),
    );
    const damping = Math.pow(DAMPING, frameFactor);
    const maxDisplacement = this.radius * 0.32;

    for (const point of this.points) {
      point.velocityX +=
        (point.baseX - point.x) * SPRING_STRENGTH * frameFactor;
      point.velocityY +=
        (point.baseY - point.y) * SPRING_STRENGTH * frameFactor;
      point.velocityX *= damping;
      point.velocityY *= damping;
      point.x += point.velocityX * frameFactor;
      point.y += point.velocityY * frameFactor;

      const deltaX = point.x - point.baseX;
      const deltaY = point.y - point.baseY;
      const distance = Math.hypot(deltaX, deltaY);

      if (distance > maxDisplacement) {
        const correction = maxDisplacement / distance;
        point.x = point.baseX + deltaX * correction;
        point.y = point.baseY + deltaY * correction;
        point.velocityX *= 0.4;
        point.velocityY *= 0.4;
      }
    }
  }
}
