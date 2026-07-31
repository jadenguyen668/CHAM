export type AudioFeedback = {
  sampleIndex: 0 | 1 | 2;
  volume: number;
  playbackRate: number;
};

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export const mapIntensityToAudio = (
  intensity: number,
  randomValue = Math.random(),
): AudioFeedback => {
  const safeIntensity = clamp01(intensity);
  const safeRandom = clamp01(randomValue);
  const sampleIndex = safeIntensity < 0.34 ? 0 : safeIntensity < 0.72 ? 1 : 2;

  return {
    sampleIndex,
    volume: 0.1 + safeIntensity * 0.5,
    playbackRate: 0.94 + safeRandom * 0.12,
  };
};

export const mapIntensityToHapticDuration = (intensity: number): number =>
  Math.round(6 + clamp01(intensity) * 12);
