export type DeformablePoint = {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
};

export type DeformationOptions = {
  influenceRadius: number;
  force: number;
  maxDisplacement: number;
};

export const deformationFalloff = (
  distance: number,
  influenceRadius: number,
): number => {
  if (influenceRadius <= 0 || distance >= influenceRadius) {
    return 0;
  }

  const normalizedDistance = Math.max(0, distance) / influenceRadius;
  const remaining = 1 - normalizedDistance;
  return remaining * remaining;
};

export const applyDeformation = (
  points: DeformablePoint[],
  touchX: number,
  touchY: number,
  centerX: number,
  centerY: number,
  options: DeformationOptions,
): number => {
  let affectedCount = 0;

  for (const point of points) {
    const touchDeltaX = point.x - touchX;
    const touchDeltaY = point.y - touchY;
    const distance = Math.hypot(touchDeltaX, touchDeltaY);
    const falloff = deformationFalloff(distance, options.influenceRadius);

    if (falloff === 0) {
      continue;
    }

    const centerDeltaX = centerX - point.x;
    const centerDeltaY = centerY - point.y;
    const centerDistance = Math.hypot(centerDeltaX, centerDeltaY) || 1;
    const displacement = options.force * falloff;
    const offsetX = (centerDeltaX / centerDistance) * displacement;
    const offsetY = (centerDeltaY / centerDistance) * displacement;

    point.x += offsetX;
    point.y += offsetY;
    point.velocityX += offsetX * 0.14;
    point.velocityY += offsetY * 0.14;

    const baseDeltaX = point.x - point.baseX;
    const baseDeltaY = point.y - point.baseY;
    const baseDistance = Math.hypot(baseDeltaX, baseDeltaY);

    if (baseDistance > options.maxDisplacement) {
      const correction = options.maxDisplacement / baseDistance;
      point.x = point.baseX + baseDeltaX * correction;
      point.y = point.baseY + baseDeltaY * correction;
    }

    affectedCount += 1;
  }

  return affectedCount;
};
