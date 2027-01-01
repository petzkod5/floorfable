import { NO_ANSWERS } from "../../../lib/design/taste.ts";
import type { TasteProfile } from "../../../lib/design/taste.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { outcomeOf } from "../saving/send-save.ts";
import { requestTaste, saveTaste } from "./designs-api.ts";

export type TasteState = {
  status: "loading" | "failed" | "saved" | "saving" | "unsaved" | "refused" | "gone";
  profile: TasteProfile;
  why: string | null;
};
type Owner = { ownerId: string; onSignedOut: () => void };

const PAUSE_MS = 500;
const NEXT_TRY_MS = 5000;
const NOTHING: Omit<TasteState, "status"> = { profile: { answers: NO_ANSWERS, designedWith: null }, why: null };

export function isStopped({ status }: TasteState): boolean {
  return status === "refused" || status === "gone";
}

export class TasteDesk {
  readonly #fableId: string;
  readonly #owner: Owner;
  readonly #listeners = new Set<() => void>();
  #state: TasteState = { ...NOTHING, status: "loading" };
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
    this.#show({ ...NOTHING, status: "loading" });
    try {
      const profile = await requestTaste(this.#fableId, this.#owner);
      this.#show({ status: "saved", profile, why: null });
    } catch (error) {
      this.#noteSignedOut(error);
      this.#show({ ...NOTHING, status: "failed" });
    }
  }

  change(changes: Partial<TasteProfile>): void {
    const profile = { ...this.#state.profile, ...changes };
    if (this.#state.status === "gone") {
      this.#show({ ...this.#state, profile });
      return;
    }
    this.#isDirty = true;
    this.#show({ status: "saving", profile, why: null });
    this.#sendLater(PAUSE_MS);
  }

  async finish(): Promise<boolean> {
    clearTimeout(this.#timer);
    await this.#sending;
    if (this.#isDirty && !isStopped(this.#state)) {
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
        this.#show({ status: "saved", profile, why: null });
      }
    } catch (error) {
      this.#isDirty = true;
      this.#noteSignedOut(error);
      this.#noteUnsaved(error, profile);
    }
  }

  #noteUnsaved(error: unknown, sent: TasteProfile): void {
    const outcome = outcomeOf(error);
    if (outcome.kind === "unsure" || outcome.kind === "signed-out") {
      this.#show({ ...this.#state, status: "unsaved" });
      this.#sendLater(NEXT_TRY_MS);
    } else if (outcome.kind === "gone") {
      this.#show({ ...this.#state, status: "gone" });
    } else if (this.#state.profile === sent) {
      this.#show({ ...this.#state, status: "refused", why: outcome.why ?? null });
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
