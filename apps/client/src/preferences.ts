export type FeedbackPreferences = {
  soundEnabled: boolean;
  hapticEnabled: boolean;
};

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

const STORAGE_KEY = "cham:feedback-preferences:v1";
export const DEFAULT_FEEDBACK_PREFERENCES: FeedbackPreferences = {
  soundEnabled: true,
  hapticEnabled: true,
};

export const loadFeedbackPreferences = (
  storage: PreferenceStorage | undefined,
): FeedbackPreferences => {
  if (!storage) {
    return { ...DEFAULT_FEEDBACK_PREFERENCES };
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_FEEDBACK_PREFERENCES };
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      soundEnabled:
        typeof parsed["soundEnabled"] === "boolean"
          ? parsed["soundEnabled"]
          : true,
      hapticEnabled:
        typeof parsed["hapticEnabled"] === "boolean"
          ? parsed["hapticEnabled"]
          : true,
    };
  } catch {
    return { ...DEFAULT_FEEDBACK_PREFERENCES };
  }
};

export const saveFeedbackPreferences = (
  storage: PreferenceStorage | undefined,
  preferences: FeedbackPreferences,
): void => {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Storage can be unavailable in private or restricted browser modes.
  }
};
