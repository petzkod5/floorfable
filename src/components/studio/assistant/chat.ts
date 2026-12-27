import type { ActionResult, Message, MessageReply } from "../../../lib/assistant/conversation.ts";
import { AppError } from "../../app-error.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { deleteConversation, letGoOn, requestConversation, requestMessage, sendMessage } from "./assistant-api.ts";
import type { Workplace } from "./bench.ts";
import { EMPTY_CHAT, endingOf, findUnfinished, newMessage, putMessage, resume } from "./chat-state.ts";
import type { ChatState } from "./chat-state.ts";
import { explain, NOT_ANSWERING, NOT_SAVED, PAUSED } from "./describe-problem.ts";
import { performAll } from "./perform-all.ts";
import { followMessage, patiently } from "./run-message.ts";
import { hasReachedServer, startRun, stopOnServer } from "./run.ts";
import type { Run } from "./run.ts";

const NEVER = new AbortController().signal;

export class Chat {
  readonly #ownerId: string;
  readonly #listeners = new Set<() => void>();
  #state = EMPTY_CHAT;
  #workplace: Workplace | null = null;
  #run: Run | null = null;
  #ending: Promise<void> | null = null;

  constructor(ownerId: string) {
    this.#ownerId = ownerId;
  }

  moveTo(workplace: Workplace): void {
    this.#workplace = workplace;
  }

  readonly getState = (): ChatState => this.#state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  show(fableId: string | null): void {
    if (fableId === this.#state.fableId) {
      return;
    }
    const isSavedForMessage = this.#run?.fable === null || this.#run?.fable === fableId;
    if (isSavedForMessage && this.#state.fableId === null) {
      this.#change({ fableId });
      return;
    }
    this.leave();
    this.#change({ ...EMPTY_CHAT, draft: this.#state.draft, fableId });
  }

  async read(): Promise<void> {
    const { fableId, status } = this.#state;
    if (status === "loading" || status === "ready") {
      return;
    }
    this.#change({ status: fableId === null ? "ready" : "loading" });
    if (fableId === null) {
      return;
    }
    try {
      const messages = await requestConversation(fableId, this.#asker(NEVER));
      this.#takeConversation(fableId, messages);
    } catch (error) {
      if (this.#state.fableId === fableId) {
        this.#change({ status: "failed" });
        this.report(error);
      }
    }
  }

  type(draft: string): void {
    this.#change({ draft });
  }

  send(words: string): void {
    if (this.#run) {
      return;
    }
    const id = crypto.randomUUID();
    this.#change({ messages: putMessage(this.#state.messages, newMessage(id, words)) });
    this.#start(startRun({ id, kind: "new", fable: this.#state.fableId }, async (run) => this.#begin(run, words)));
  }

  goOn(id: string): void {
    if (!this.#run) {
      this.#change({ messages: resume(this.#state.messages, id) });
      const place = { id, kind: "resumed", fable: this.#state.fableId } as const;
      this.#start(
        startRun(place, async (run) => patiently(async () => letGoOn(id, this.#asker(NEVER)), this.#patience(run))),
      );
    }
  }

  stop(): void {
    const run = this.#run;
    if (run) {
      this.#letGo(run);
      this.#ending = this.#stopForSure(run);
    }
  }

  leave(): void {
    if (this.#run?.kind === "elsewhere") {
      this.#letGo(this.#run);
    }
    this.stop();
  }

  async clear(): Promise<void> {
    const { fableId } = this.#state;
    if (this.#run || fableId === null) {
      return;
    }
    try {
      await deleteConversation(fableId, this.#asker(NEVER));
      this.#change({ messages: [], offers: [], problem: null });
    } catch (error) {
      this.report(error);
    }
  }

  report(error: unknown): void {
    this.#noteSignedOut(error);
    this.#change({ problem: explain(error) });
  }

  dropOffer(id: string): void {
    this.#change({ offers: this.#state.offers.filter((offer) => offer.id !== id) });
  }

  async #begin(run: Omit<Run, "begun">, words: string): Promise<MessageReply> {
    const { signal } = run.controller;
    await this.#ending;
    const fable = await this.#here().save();
    signal.throwIfAborted();
    if (fable === null) {
      throw new AppError(NOT_SAVED);
    }
    run.fable = fable;
    const message = { id: run.id, fable, words, home: this.#here().describe() };
    return patiently(async () => sendMessage(message, this.#asker(NEVER)), this.#patience(run));
  }

  #start(run: Run): void {
    this.#run = run;
    this.#change({ running: run.id, news: null, problem: null });
    void this.#follow(run);
  }

  async #follow(run: Run): Promise<void> {
    const { signal } = run.controller;
    try {
      const first = await run.begun;
      signal.throwIfAborted();
      await followMessage(first, {
        ...this.#asker(signal),
        ...this.#patience(run),
        perform: run.kind === "elsewhere" ? null : async (message) => this.#perform(run, message),
        onReply: (reply) => this.#take(run, reply),
      });
      this.#run = this.#run === run ? null : this.#run;
      this.#change({ running: this.#run?.id ?? null, news: null });
    } catch (error) {
      if (!signal.aborted) {
        this.#fail(run, error);
      }
    }
  }

  #take(run: Run, { message, isPaused }: MessageReply): void {
    const ending = endingOf(message);
    run.unreported = { round: message.round, steps: [] };
    this.#change({
      messages: putMessage(this.#state.messages, message),
      ...(ending !== null && { said: { words: ending, count: this.#state.said.count + 1 } }),
      news: isPaused && message.state === "waiting" ? PAUSED : null,
    });
  }

  async #perform(run: Run, message: Message): Promise<ActionResult[]> {
    return performAll(message, {
      run,
      ownerId: this.#ownerId,
      look: () => this.#here(),
      offer: (deed) =>
        this.#change({ offers: [...this.#state.offers, { id: crypto.randomUUID(), message: run.id, deed }] }),
      onStep: () => {
        const steps = [...message.steps, ...run.unreported.steps];
        this.#change({ messages: putMessage(this.#state.messages, { ...message, steps }) });
      },
    });
  }

  #fail(run: Run, error: unknown): void {
    this.#letGo(run);
    this.report(error);
    this.#ending = this.#stopForSure(run);
  }

  #letGo(run: Run): void {
    run.controller.abort();
    this.#run = null;
    const messages = this.#state.messages.map((message) =>
      message.id === run.id && message.state !== "paused" ? { ...message, state: "stopped" as const } : message,
    );
    this.#change({ messages, running: null, news: null });
  }

  async #stopForSure(run: Run): Promise<void> {
    if (!(await hasReachedServer(run)) && run.kind === "new") {
      this.#withdraw(run);
    }
    if (run.fable === null) {
      return;
    }
    try {
      const { message } = await stopOnServer(run, this.#ownerId);
      if (this.#state.messages.some(({ id }) => id === message.id)) {
        this.#change({ messages: putMessage(this.#state.messages, message) });
      }
    } catch (error) {
      console.warn("The assistant couldn't be stopped on the server.", error);
    }
  }

  #withdraw({ id }: Run): void {
    const { messages, draft } = this.#state;
    const words = messages.find((message) => message.id === id)?.words ?? "";
    this.#change({
      messages: messages.filter((message) => message.id !== id),
      draft: [words, draft].filter(Boolean).join("\n"),
    });
  }

  #takeConversation(fableId: string, messages: Message[]): void {
    if (this.#state.fableId !== fableId) {
      return;
    }
    const known = new Set(messages.map(({ id }) => id));
    const added = this.#state.messages.filter(({ id }) => !known.has(id));
    this.#change({ status: "ready", messages: [...messages, ...added] });
    const unfinished = findUnfinished(messages);
    if (unfinished && !this.#run) {
      const place = { id: unfinished.id, kind: "elsewhere", fable: fableId } as const;
      this.#start(startRun(place, async () => requestMessage(place.id, this.#asker(NEVER))));
    }
  }

  #here(): Workplace {
    if (!this.#workplace) {
      throw new Error("The assistant has no studio to work in.");
    }
    return this.#workplace;
  }

  #noteSignedOut(error: unknown): void {
    if (error instanceof SignedOutError) {
      this.#here().onSignedOut();
    }
  }

  #asker(signal: AbortSignal): { ownerId: string; signal: AbortSignal } {
    return { ownerId: this.#ownerId, signal };
  }

  #patience({ controller }: Pick<Run, "controller">): { signal: AbortSignal; onNoAnswer: () => void } {
    return { signal: controller.signal, onNoAnswer: () => this.#change({ news: NOT_ANSWERING }) };
  }

  #change(changes: Partial<ChatState>): void {
    this.#state = { ...this.#state, ...changes };
    for (const listener of this.#listeners) {
      listener();
    }
  }
}
