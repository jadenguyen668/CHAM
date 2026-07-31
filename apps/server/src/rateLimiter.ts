export interface RateLimitOptions {
  maxActions: number;
  windowMs: number;
}

export const DEFAULT_RATE_LIMIT: RateLimitOptions = {
  maxActions: 12,
  windowMs: 10_000,
};

export const DEFAULT_TOUCH_RATE_LIMIT: RateLimitOptions = {
  maxActions: 35,
  windowMs: 1_000,
};

export class FixedWindowRateLimiter {
  #actionCount = 0;
  #windowStartedAt = Date.now();
  readonly #options: RateLimitOptions;

  constructor(options: RateLimitOptions = DEFAULT_RATE_LIMIT) {
    this.#options = options;
  }

  allow(now = Date.now()): boolean {
    if (now - this.#windowStartedAt >= this.#options.windowMs) {
      this.#windowStartedAt = now;
      this.#actionCount = 0;
    }

    this.#actionCount += 1;
    return this.#actionCount <= this.#options.maxActions;
  }
}
