import { mapIntensityToHapticDuration } from "../audio/feedbackMapping";

const DRAG_HAPTIC_INTERVAL_MS = 85;

export class HapticsManager {
  private lastDragPulse = 0;
  private enabled = true;
  private pageVisible = true;

  get isSupported(): boolean {
    return typeof navigator.vibrate === "function";
  }

  get isEnabled(): boolean {
    return this.enabled && this.pageVisible && this.isSupported;
  }

  setPageVisible(visible: boolean): void {
    this.pageVisible = visible;
    if (!visible && this.isSupported) {
      navigator.vibrate(0);
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (!enabled && this.isSupported) {
      navigator.vibrate(0);
    }
  }

  pulse(intensity: number, continuous: boolean): void {
    if (!this.isEnabled) {
      return;
    }

    const now = performance.now();
    if (continuous && now - this.lastDragPulse < DRAG_HAPTIC_INTERVAL_MS) {
      return;
    }

    try {
      navigator.vibrate(mapIntensityToHapticDuration(intensity));
      if (continuous) {
        this.lastDragPulse = now;
      }
    } catch {
      // Unsupported or blocked haptics never interrupt the touch interaction.
    }
  }
}
