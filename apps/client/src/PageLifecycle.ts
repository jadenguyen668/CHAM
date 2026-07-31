export type VisibilitySource = {
  visibilityState: DocumentVisibilityState;
  addEventListener: (type: "visibilitychange", listener: () => void) => void;
  removeEventListener: (type: "visibilitychange", listener: () => void) => void;
};

export type LifecycleActions = {
  onHidden: () => void;
  onVisible: () => void;
};

export class PageLifecycle {
  readonly #source: VisibilitySource;
  readonly #actions: LifecycleActions;
  #started = false;
  #lastVisible: boolean | undefined;

  constructor(source: VisibilitySource, actions: LifecycleActions) {
    this.#source = source;
    this.#actions = actions;
  }

  start(): void {
    if (this.#started) {
      return;
    }
    this.#started = true;
    this.#source.addEventListener("visibilitychange", this.#handleChange);
    this.#sync();
  }

  stop(): void {
    if (!this.#started) {
      return;
    }
    this.#started = false;
    this.#source.removeEventListener("visibilitychange", this.#handleChange);
  }

  readonly #handleChange = (): void => this.#sync();

  #sync(): void {
    const visible = this.#source.visibilityState === "visible";
    if (visible === this.#lastVisible) {
      return;
    }
    this.#lastVisible = visible;
    if (visible) {
      this.#actions.onVisible();
    } else {
      this.#actions.onHidden();
    }
  }
}
