import { describe, expect, it } from "vitest";

import {
  DEFAULT_FEEDBACK_PREFERENCES,
  loadFeedbackPreferences,
  saveFeedbackPreferences,
} from "../src/preferences";

class MemoryStorage {
  value: string | null = null;

  getItem(): string | null {
    return this.value;
  }

  setItem(_key: string, value: string): void {
    this.value = value;
  }
}

describe("feedback preferences", () => {
  it("uses safe defaults when storage is empty or malformed", () => {
    const storage = new MemoryStorage();
    expect(loadFeedbackPreferences(storage)).toEqual(
      DEFAULT_FEEDBACK_PREFERENCES,
    );
    storage.value = "{invalid";
    expect(loadFeedbackPreferences(storage)).toEqual(
      DEFAULT_FEEDBACK_PREFERENCES,
    );
  });

  it("persists sound and haptic choices", () => {
    const storage = new MemoryStorage();
    saveFeedbackPreferences(storage, {
      soundEnabled: false,
      hapticEnabled: true,
    });
    expect(loadFeedbackPreferences(storage)).toEqual({
      soundEnabled: false,
      hapticEnabled: true,
    });
  });
});
