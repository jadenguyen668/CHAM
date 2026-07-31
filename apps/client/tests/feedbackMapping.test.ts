import { describe, expect, it } from "vitest";

import {
  mapIntensityToAudio,
  mapIntensityToHapticDuration,
} from "../src/audio/feedbackMapping";

describe("sensory feedback mapping", () => {
  it("maps stronger touches to louder feedback", () => {
    expect(mapIntensityToAudio(0.9, 0.5).volume).toBeGreaterThan(
      mapIntensityToAudio(0.1, 0.5).volume,
    );
  });

  it("selects one of three samples by intensity", () => {
    expect(mapIntensityToAudio(0.1, 0.5).sampleIndex).toBe(0);
    expect(mapIntensityToAudio(0.5, 0.5).sampleIndex).toBe(1);
    expect(mapIntensityToAudio(0.9, 0.5).sampleIndex).toBe(2);
  });

  it("keeps pitch variation within a narrow range", () => {
    expect(mapIntensityToAudio(0.5, 0).playbackRate).toBeCloseTo(0.94);
    expect(mapIntensityToAudio(0.5, 1).playbackRate).toBeCloseTo(1.06);
  });

  it("clamps values outside the intensity range", () => {
    expect(mapIntensityToAudio(-1, 0.5).volume).toBeCloseTo(0.1);
    expect(mapIntensityToAudio(2, 0.5).volume).toBeCloseTo(0.6);
  });

  it("maps intensity to a short haptic pulse", () => {
    expect(mapIntensityToHapticDuration(0)).toBe(6);
    expect(mapIntensityToHapticDuration(1)).toBe(18);
  });
});
