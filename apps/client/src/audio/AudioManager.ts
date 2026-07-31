import { mapIntensityToAudio } from "./feedbackMapping";

const SOUND_URLS = [
  "/audio/touch-soft.wav",
  "/audio/touch-medium.wav",
  "/audio/touch-deep.wav",
] as const;

const MAX_SIMULTANEOUS_VOICES = 8;
const DRAG_INTERVAL_MS = 45;

export class AudioManager {
  private context?: AudioContext;
  private buffers?: readonly AudioBuffer[];
  private loading?: Promise<readonly AudioBuffer[]>;
  private readonly activeSources = new Set<AudioBufferSourceNode>();
  private lastDragPlayback = 0;
  private enabled = true;
  private pageVisible = true;

  get isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (!enabled) {
      for (const source of this.activeSources) {
        source.stop();
      }
      this.activeSources.clear();
    }
  }

  async play(intensity: number, continuous: boolean): Promise<void> {
    if (!this.enabled || !this.pageVisible) {
      return;
    }

    const now = performance.now();
    if (continuous && now - this.lastDragPlayback < DRAG_INTERVAL_MS) {
      return;
    }

    if (this.activeSources.size >= MAX_SIMULTANEOUS_VOICES) {
      return;
    }

    try {
      const context = await this.getReadyContext();
      const buffers = await this.getBuffers(context);

      if (!this.enabled || !this.pageVisible) {
        return;
      }

      const feedback = mapIntensityToAudio(intensity);
      const buffer = buffers[feedback.sampleIndex];

      if (!buffer) {
        return;
      }

      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.playbackRate.value = feedback.playbackRate;
      gain.gain.value = feedback.volume;
      source.connect(gain);
      gain.connect(context.destination);
      source.addEventListener(
        "ended",
        () => {
          this.activeSources.delete(source);
          source.disconnect();
          gain.disconnect();
        },
        { once: true },
      );

      this.activeSources.add(source);
      source.start();

      if (continuous) {
        this.lastDragPlayback = now;
      }
    } catch {
      // Audio support and decoding vary by browser. Touch remains functional.
    }
  }

  setPageVisible(visible: boolean): void {
    this.pageVisible = visible;
    if (!visible) {
      for (const source of this.activeSources) {
        source.stop();
      }
      this.activeSources.clear();
      void this.context?.suspend().catch(() => undefined);
    }
  }

  private async getReadyContext(): Promise<AudioContext> {
    this.context ??= new AudioContext();

    if (this.context.state === "suspended") {
      await this.context.resume();
    }

    return this.context;
  }

  private getBuffers(context: AudioContext): Promise<readonly AudioBuffer[]> {
    this.loading ??= Promise.all(
      SOUND_URLS.map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Unable to load local sound: ${url}`);
        }
        return context.decodeAudioData(await response.arrayBuffer());
      }),
    ).then((buffers) => {
      this.buffers = buffers;
      return buffers;
    });

    return this.buffers ? Promise.resolve(this.buffers) : this.loading;
  }
}
