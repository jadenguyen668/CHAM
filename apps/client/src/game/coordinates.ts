export type RectangleBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type NormalizedPoint = {
  x: number;
  y: number;
};

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export const normalizeCoordinates = (
  x: number,
  y: number,
  bounds: RectangleBounds,
): NormalizedPoint => {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: clamp01((x - bounds.x) / bounds.width),
    y: clamp01((y - bounds.y) / bounds.height),
  };
};

export const denormalizeCoordinates = (
  point: NormalizedPoint,
  bounds: RectangleBounds,
): NormalizedPoint => ({
  x: bounds.x + clamp01(point.x) * bounds.width,
  y: bounds.y + clamp01(point.y) * bounds.height,
});
