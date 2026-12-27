import { NO_ANSWERS } from "../../../lib/design/taste.ts";
import type { TasteProfile } from "../../../lib/design/taste.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { requestTaste, saveTaste } from "./designs-api.ts";

export type TasteState = {
  status: "loading" | "failed" | "saved" | "saving" | "unsaved";
  profile: TasteProfile;
};
type Owner = { ownerId: string; onSignedOut: () => void };

const PAUSE_MS = 500;
const NEXT_TRY_MS = 5000;
const NOTHING: TasteProfile = { answers: NO_ANSWERS, designedWith: null };

export class TasteDesk {
  readonly #fableId: string;
  readonly #owner: Owner;
  readonly #listeners = new Set<() => void>();
  #state: TasteState = { status: "loading", profile: NOTHING };
  #timer: ReturnType<typeof setTimeout> | undefined;
  #sending: Promise<void> | null = null;
  #isDirty = false;

  constructor(fableId: string, owner: Owner) {
    this.#fableId = fableId;
    this.#owner = owner;
  }

  readonly getState = (): TasteState => this.#state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  async load(): Promise<void> {
    this.#show({ status: "loading", profile: NOTHING });
    try {
      const profile = await requestTaste(this.#fableId, this.#owner);
      this.#show({ status: "saved", profile });
    } catch (error) {
      this.#noteSignedOut(error);
      this.#show({ status: "failed", profile: NOTHING });
    }
  }

  change(changes: Partial<TasteProfile>): void {
    this.#isDirty = true;
    this.#show({ status: "saving", profile: { ...this.#state.profile, ...changes } });
    this.#sendLater(PAUSE_MS);
  }

  async finish(): Promise<boolean> {
    clearTimeout(this.#timer);
    await this.#sending;
    if (this.#isDirty) {
      await this.#start();
    }
    return !this.#isDirty;
  }

  #sendLater(wait: number): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      void this.finish();
    }, wait);
  }

  async #start(): Promise<void> {
    this.#sending = this.#send();
    await this.#sending;
    this.#sending = null;
  }

  async #send(): Promise<void> {
    const { profile } = this.#state;
    this.#isDirty = false;
    try {
      await saveTaste(this.#fableId, profile, this.#owner);
      if (this.#state.profile === profile) {
        this.#show({ status: "saved", profile });
      }
    } catch (error) {
      this.#isDirty = true;
      this.#noteSignedOut(error);
      this.#show({ ...this.#state, status: "unsaved" });
      this.#sendLater(NEXT_TRY_MS);
    }
  }

  #noteSignedOut(error: unknown): void {
    if (error instanceof SignedOutError) {
      this.#owner.onSignedOut();
    }
  }

  #show(state: TasteState): void {
    this.#state = state;
    for (const listener of this.#listeners) {
      listener();
    }
  }
}
