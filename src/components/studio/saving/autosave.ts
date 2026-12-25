import { isSameState, newDesk, pauseAfter, revise } from "./desk.ts";
import type { Desk, Outcome, Save, SavedAs, SaveState, SaveStatus, Scope, Stop } from "./desk.ts";

export type AutosaveOptions<Work> = {
  send: (save: Save<Work>) => Promise<Outcome>;
  differs: (before: Work, after: Work, scope: Scope) => boolean;
};

const QUIET_MS = 1000;
const LONGEST_WAIT_MS = 5000;

export class Autosave<Work> {
  readonly #options: AutosaveOptions<Work>;
  readonly #listeners = new Set<() => void>();
  readonly #waiting = new Set<(isSaved: boolean) => void>();
  #desk: Desk<Work>;
  #state: SaveState;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #isInHurry = false;
  #onCopied: ((copy: Work) => void) | null = null;

  constructor(sample: Work, options: AutosaveOptions<Work>) {
    this.#options = options;
    this.#desk = newDesk({ now: sample, kept: sample });
    this.#state = this.#describe();
  }

  readonly getState = (): SaveState => this.#state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  readonly whenCopied = (listener: (copy: Work) => void): (() => void) => {
    this.#onCopied = listener;
    return () => {
      this.#onCopied = null;
    };
  };

  get work(): Work {
    return this.#desk.now;
  }

  get idForReading(): string | null {
    const { id, revision, save } = this.#desk;
    return revision === null && save === null ? null : id;
  }

  get isUnsaved(): boolean {
    const { save, kept, now, revision } = this.#desk;
    return save !== null || kept === null || this.#options.differs(kept, now, revision === null ? "home" : "all");
  }

  get isSettled(): boolean {
    const { save, kept, now, revision } = this.#desk;
    const scope = revision === null ? "home" : "settled";
    return save === null && kept !== null && !this.#options.differs(kept, now, scope);
  }

  openNew(work: Work): void {
    this.#sitDown(newDesk({ now: work, kept: null }));
  }

  openSaved(work: Work, saved: SavedAs): void {
    this.#sitDown(newDesk({ ...saved, now: work, kept: work }));
  }

  change(work: Work): void {
    const desk = this.#desk;
    const isSame = !this.#options.differs(desk.now, work, "all");
    desk.now = work;
    if (isSame) {
      return;
    }
    desk.isNewCopy = false;
    if (desk.stop === "refused" || (desk.stop === "full" && !this.isUnsaved)) {
      desk.stop = null;
    }
    desk.changedAt = performance.now();
    desk.waitingSince = this.isUnsaved ? (desk.waitingSince ?? desk.changedAt) : null;
    this.#carryOn();
  }

  hurry(): void {
    this.#isInHurry = this.isUnsaved && this.#desk.stop === null;
    this.#carryOn();
  }

  resume(after: Stop): void {
    if (this.#desk.stop === after) {
      this.#desk.stop = null;
      this.hurry();
    }
  }

  async finish(): Promise<boolean> {
    await this.#desk.sending;
    const { promise, resolve } = Promise.withResolvers<boolean>();
    this.#waiting.add(resolve);
    this.hurry();
    return promise;
  }

  async copy(toCopy: (work: Work) => Work): Promise<void> {
    const desk = this.#desk;
    const isSaved = desk.stop !== null || (await this.finish());
    if (!isSaved || desk !== this.#desk) {
      return;
    }
    const { id, revision, kept, now, stop } = desk;
    const copy = newDesk({ now, kept: null });
    copy.save = packed({ ...copy, now: toCopy(now) });
    copy.copiedFrom = { id, revision, kept, stop };
    this.#sitDown(copy);
  }

  keepOriginal(): void {
    this.#desk.copyStop = null;
    this.resume("copy-refused");
  }

  startAgain(): void {
    this.#sitDown(newDesk({ now: this.#desk.now, kept: null }));
  }

  async hold(id: string): Promise<void> {
    const desk = this.#desk;
    if (desk.id === id) {
      desk.isHeld = true;
      this.#carryOn();
      await desk.sending;
    }
  }

  release(id: string): void {
    if (this.#desk.id === id) {
      this.#desk.isHeld = false;
      this.hurry();
    }
  }

  forget(id: string): void {
    if (this.#desk.id === id) {
      this.letGo();
    }
  }

  letGo(): void {
    const { now } = this.#desk;
    this.#sitDown(newDesk({ now, kept: now }));
  }

  #sitDown(desk: Desk<Work>): void {
    this.#desk = desk;
    this.#isInHurry = false;
    this.#carryOn();
  }

  #carryOn(): void {
    const desk = this.#desk;
    clearTimeout(this.#timer);
    if (desk.stop === null && !desk.isHeld && !desk.sending && this.isUnsaved) {
      const delay = this.#delay();
      if (delay > 0) {
        this.#timer = setTimeout(() => this.#start(desk), delay);
      } else {
        this.#start(desk);
      }
    }
    this.#publish();
    this.#answerWaiting();
  }

  #start(desk: Desk<Work>): void {
    desk.sending = this.#send(desk);
    this.#publish();
  }

  #delay(): number {
    const { save, retryAt, changedAt, waitingSince } = this.#desk;
    if (this.#isInHurry) {
      return 0;
    }
    const quietAt = Math.min(changedAt + QUIET_MS, (waitingSince ?? changedAt) + LONGEST_WAIT_MS);
    return (save ? retryAt : quietAt) - performance.now();
  }

  async #send(desk: Desk<Work>): Promise<void> {
    const save = desk.save ?? packed(desk);
    desk.save = save;
    desk.waitingSince = null;
    const outcome = await this.#options.send(save);
    desk.sending = null;
    if (desk === this.#desk) {
      this.#take(save, outcome);
      this.#carryOn();
    }
  }

  #take(save: Save<Work>, outcome: Outcome): void {
    const desk = this.#desk;
    if (outcome.kind === "saved") {
      this.#keep(save, outcome.revision);
      return;
    }
    this.#isInHurry = false;
    if (outcome.kind === "unsure") {
      const failures = desk.failures + 1;
      revise(desk, { failures, retryAt: performance.now() + pauseAfter(failures) });
    } else if (outcome.kind === "signed-out") {
      desk.stop = outcome.kind;
    } else {
      const { kind, why = null } = outcome;
      const { copiedFrom } = desk;
      revise(desk, { why, save: null, failures: 0, copiedFrom: null });
      revise(
        desk,
        copiedFrom ? { ...copiedFrom, stop: copiedFrom.stop ?? "copy-refused", copyStop: kind } : { stop: kind },
      );
    }
  }

  #keep(save: Save<Work>, revision: number): void {
    const desk = this.#desk;
    const isCopy = desk.copiedFrom !== null;
    revise(desk, { revision, kept: save.work, save: null, copiedFrom: null, failures: 0, copyStop: null });
    if (isCopy) {
      this.#onCopied?.(save.work);
    }
    desk.isNewCopy ||= isCopy;
    this.#isInHurry &&= !this.isSettled;
  }

  #answerWaiting(): void {
    const { stop, failures, sending } = this.#desk;
    const { isSettled } = this;
    const isStuck = stop !== null || (failures > 0 && !sending);
    if (isSettled || isStuck) {
      const answers = [...this.#waiting];
      this.#waiting.clear();
      for (const answer of answers) {
        answer(isSettled);
      }
    }
  }

  #publish(): void {
    const next = this.#describe();
    if (!isSameState(next, this.#state)) {
      this.#state = next;
      for (const listener of this.#listeners) {
        listener();
      }
    }
  }

  #describe(): SaveState {
    const { id, revision, why, copyStop, isNewCopy } = this.#desk;
    return { status: this.#status(), fableId: revision === null ? null : id, why, copyStop, isNewCopy };
  }

  #status(): SaveStatus {
    const { stop, failures, revision } = this.#desk;
    if (stop) {
      return stop;
    }
    if (this.isUnsaved) {
      return failures > 0 ? "retrying" : "saving";
    }
    return revision === null ? "unkept" : "saved";
  }
}

function packed<Work>({ id, revision, kept, now }: Desk<Work>): Save<Work> {
  return { saveId: crypto.randomUUID(), id, revision, before: kept, work: now };
}
