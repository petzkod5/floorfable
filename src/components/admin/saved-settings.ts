import type { AccessSettings } from "../../lib/access-rules.ts";
import { NO_ANSWER } from "../../lib/no-answer.ts";

export type SettingChange = Pick<AccessSettings, "newAccounts"> | Pick<AccessSettings, "isSignInOn">;
type Field = keyof AccessSettings;
export type SaveAnswer = { kind: "saved" } | { kind: "refused" | "unsure"; problem: string };
export type SettingsServer = {
  load: () => Promise<AccessSettings | null>;
  save: (wanted: SettingChange) => Promise<SaveAnswer>;
};
export type SettingsState = {
  settings: AccessSettings | null;
  saving: Partial<AccessSettings>;
  problems: Partial<Record<Field, string>>;
};
type Change = {
  wanted: SettingChange;
  answer: SaveAnswer | null;
  problem: string | null;
  finish: (problem: string | null) => void;
};

export class SavedSettings {
  #settings: AccessSettings | null;
  #state: SettingsState;
  #lastAsked = 0;
  #lastAnswered = 0;
  readonly #changes = new Map<Field, Change>();
  readonly #listeners = new Set<() => void>();
  readonly #server: SettingsServer;

  constructor(settings: AccessSettings, server: SettingsServer) {
    this.#settings = settings;
    this.#state = { settings, saving: {}, problems: {} };
    this.#server = server;
  }

  readonly getState = (): SettingsState => this.#state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  readonly change = async (wanted: SettingChange): Promise<string | null> => {
    const field = fieldOf(wanted);
    if (field in this.#state.saving) {
      return null;
    }
    const { promise, resolve } = Promise.withResolvers<string | null>();
    const change: Change = { wanted, answer: null, problem: null, finish: resolve };
    this.#changes.set(field, change);
    this.#publish();
    change.answer = await this.#server.save(wanted);
    void this.refresh();
    return promise;
  };

  readonly refresh = async (): Promise<void> => {
    this.#lastAsked += 1;
    const turn = this.#lastAsked;
    const answered = [...this.#changes.values()].filter(({ answer, problem }) => answer !== null && problem === null);
    const latest = await this.#server.load();
    if (turn < this.#lastAnswered) {
      return;
    }
    this.#lastAnswered = turn;
    this.#settings = latest ?? this.#settings;
    for (const change of answered) {
      this.#settle(change, latest);
    }
    this.#forgetProblemsSolvedIn(latest);
    this.#publish();
  };

  #settle(change: Change, latest: AccessSettings | null): void {
    const { wanted, answer, finish } = change;
    const field = fieldOf(wanted);
    if (!answer || this.#changes.get(field) !== change) {
      return;
    }
    if (answer.kind === "saved") {
      this.#settings = latest ?? (this.#settings && { ...this.#settings, ...wanted });
      this.#changes.delete(field);
      finish(null);
    } else if (latest && holds(latest, wanted)) {
      this.#changes.delete(field);
      finish(null);
    } else if (latest || answer.kind === "refused") {
      change.problem = answer.problem;
      finish(answer.problem);
    } else {
      this.#settings = null;
      finish(NO_ANSWER);
    }
  }

  #forgetProblemsSolvedIn(latest: AccessSettings | null): void {
    for (const [field, { wanted, problem }] of this.#changes) {
      if (problem !== null && latest && holds(latest, wanted)) {
        this.#changes.delete(field);
      }
    }
  }

  #publish(): void {
    const saving: SettingsState["saving"] = {};
    const problems: SettingsState["problems"] = {};
    for (const [field, { wanted, problem }] of this.#changes) {
      if (problem === null) {
        Object.assign(saving, wanted);
      } else {
        problems[field] = problem;
      }
    }
    this.#state = { settings: this.#settings, saving, problems };
    for (const listener of this.#listeners) {
      listener();
    }
  }
}

function fieldOf(wanted: SettingChange): Field {
  return "newAccounts" in wanted ? "newAccounts" : "isSignInOn";
}

function holds(settings: AccessSettings, wanted: SettingChange): boolean {
  return "newAccounts" in wanted
    ? settings.newAccounts === wanted.newAccounts
    : settings.isSignInOn === wanted.isSignInOn;
}
