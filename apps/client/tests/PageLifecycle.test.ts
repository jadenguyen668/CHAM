import { describe, expect, it, vi } from "vitest";

import { PageLifecycle, type VisibilitySource } from "../src/PageLifecycle";

class FakeVisibilitySource implements VisibilitySource {
  visibilityState: DocumentVisibilityState = "visible";
  listener: (() => void) | undefined;

  addEventListener(_type: "visibilitychange", listener: () => void): void {
    this.listener = listener;
  }

  removeEventListener(_type: "visibilitychange", listener: () => void): void {
    if (this.listener === listener) {
      this.listener = undefined;
    }
  }

  setVisibility(state: DocumentVisibilityState): void {
    this.visibilityState = state;
    this.listener?.();
  }
}

describe("PageLifecycle", () => {
  it("pauses once in background and resumes once when visible", () => {
    const source = new FakeVisibilitySource();
    const onHidden = vi.fn();
    const onVisible = vi.fn();
    const lifecycle = new PageLifecycle(source, { onHidden, onVisible });

    lifecycle.start();
    source.setVisibility("hidden");
    source.setVisibility("hidden");
    source.setVisibility("visible");

    expect(onVisible).toHaveBeenCalledTimes(2);
    expect(onHidden).toHaveBeenCalledTimes(1);
  });

  it("stops listening after cleanup", () => {
    const source = new FakeVisibilitySource();
    const onHidden = vi.fn();
    const lifecycle = new PageLifecycle(source, {
      onHidden,
      onVisible: vi.fn(),
    });
    lifecycle.start();
    lifecycle.stop();
    source.setVisibility("hidden");
    expect(onHidden).not.toHaveBeenCalled();
  });
});
