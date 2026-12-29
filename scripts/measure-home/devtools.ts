import { once } from "node:events";

import { z } from "zod";

type Listener = (params: unknown, session: string) => void;
type Waiting = { resolve: (result: unknown) => void; reject: (error: Error) => void };

const answerSchema = z.object({
  id: z.number(),
  result: z.unknown().optional(),
  error: z.object({ message: z.string() }).optional(),
});
const eventSchema = z.object({ method: z.string(), params: z.unknown(), sessionId: z.string().default("") });
const evaluatedSchema = z.object({
  result: z.object({ value: z.unknown().optional() }),
  exceptionDetails: z.object({ text: z.string() }).optional(),
});

export class DevTools {
  private readonly socket: WebSocket;
  private readonly waiting = new Map<number, Waiting>();
  private readonly listeners = new Map<string, Listener>();
  private lastId = 0;
  private failure: Error | null = null;

  private constructor(socket: WebSocket) {
    this.socket = socket;
    socket.addEventListener("message", ({ data }) => this.receive(JSON.parse(String(data))));
    socket.addEventListener("close", () => {
      const closed = new Error("The browser closed.");
      this.failure ??= closed;
      for (const { reject } of this.waiting.values()) {
        reject(closed);
      }
    });
  }

  static async open(address: string): Promise<DevTools> {
    const socket = new WebSocket(address);
    await once(socket, "open");
    return new DevTools(socket);
  }

  on(method: string, listener: Listener): void {
    this.listeners.set(method, listener);
  }

  async ask(method: string, params: object = {}, sessionId?: string): Promise<unknown> {
    if (this.failure) {
      throw this.failure;
    }
    this.lastId += 1;
    const id = this.lastId;
    const { promise, resolve, reject } = Promise.withResolvers<unknown>();
    this.waiting.set(id, { resolve, reject });
    this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    return promise;
  }

  async failNextAskIfFails(work: Promise<unknown>): Promise<void> {
    try {
      await work;
    } catch (error) {
      this.failure ??= error instanceof Error ? error : new Error(String(error));
    }
  }

  async evaluate(expression: string, sessionId: string): Promise<unknown> {
    const answer = await this.ask(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    const { result, exceptionDetails } = evaluatedSchema.parse(answer);
    if (exceptionDetails) {
      throw new Error(`The page failed: ${exceptionDetails.text}`);
    }
    return result.value;
  }

  private receive(message: unknown): void {
    const { success, data } = answerSchema.safeParse(message);
    if (success) {
      this.settle(data);
      return;
    }
    const { method, params, sessionId } = eventSchema.parse(message);
    const listener = this.listeners.get(method);
    if (typeof listener === "function") {
      listener(params, sessionId);
    }
  }

  private settle({ id, result, error }: z.infer<typeof answerSchema>): void {
    const waiting = this.waiting.get(id);
    this.waiting.delete(id);
    if (error) {
      waiting?.reject(new Error(error.message));
    } else {
      waiting?.resolve(result);
    }
  }
}
