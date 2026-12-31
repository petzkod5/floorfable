import { randomUUID } from "node:crypto";

import { z } from "zod";

import { collectBytes } from "../../collect-bytes.ts";
import { message } from "../../message.ts";
import { pause } from "../../pause.ts";
import { GeneratorDownError } from "../generator-down-error.ts";
import type { Workflow } from "./workflow.ts";

type Call = { method?: string; body?: string | FormData; signal?: AbortSignal; maxBytes?: number };
type Run = z.infer<typeof runSchema>;
export type SavedFile = z.infer<typeof fileSchema>;
export type Outputs = ReadonlyMap<string, SavedFile>;

const REQUEST_TIMEOUT_MS = 120_000;
const RUN_TIMEOUT_MS = 20 * 60_000;
const POLL_MS = 1000;
const MAX_ANSWER_BYTES = 16 * 1024 * 1024;
const MAX_FILE_BYTES = 64 * 1024 * 1024;

const fileSchema = z.object({ filename: z.string(), subfolder: z.string(), type: z.string() });
const statsSchema = z.object({ system: z.object({ comfyui_version: z.string().min(1).max(50) }) });
const uploadSchema = z.object({ name: z.string().min(1) });
const eventSchema = z.tuple([z.string(), z.unknown()]);
const outputSchema = z.record(z.string(), z.unknown());
const runSchema = z.object({
  status: z.object({ status_str: z.string(), messages: z.array(eventSchema) }),
  outputs: z.record(z.string(), outputSchema),
});
const historySchema = z.record(z.string(), runSchema);
const failureSchema = z.object({ node_type: z.string(), exception_message: z.string() });

export class ComfyUi {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async readVersion(signal: AbortSignal): Promise<string> {
    return this.whileUp(async () => {
      const { system } = statsSchema.parse(await this.askJson("system_stats", { signal }));
      return system.comfyui_version;
    });
  }

  async upload(picture: Buffer, name: string, signal: AbortSignal): Promise<string> {
    const body = new FormData();
    body.set("image", new Blob([new Uint8Array(picture)]), name);
    body.set("overwrite", "true");
    return this.whileUp(async () => {
      const answer = await this.askJson("upload/image", { method: "POST", body, signal });
      return uploadSchema.parse(answer).name;
    });
  }

  async run(workflow: Workflow, signal: AbortSignal): Promise<Outputs> {
    const id = randomUUID();
    const body = JSON.stringify({ prompt: workflow, prompt_id: id });
    const timed = AbortSignal.any([signal, AbortSignal.timeout(RUN_TIMEOUT_MS)]);
    try {
      await this.whileUp(async () => this.askJson("prompt", { method: "POST", body, signal }));
      return findFiles(await this.waitFor(id, timed));
    } catch (error) {
      if (timed.aborted) {
        await this.cancel(id);
      }
      throw error;
    }
  }

  async download({ filename, subfolder, type }: SavedFile, signal: AbortSignal): Promise<Buffer> {
    const query = new URLSearchParams({ filename, subfolder, type });
    return this.ask(`view?${query.toString()}`, { signal, maxBytes: MAX_FILE_BYTES });
  }

  async unload(): Promise<void> {
    await this.ask("free", { method: "POST", body: JSON.stringify({ unload_models: true, free_memory: true }) });
  }

  private async waitFor(id: string, signal: AbortSignal): Promise<Run> {
    const { [id]: run } = historySchema.parse(await this.askJson(`history/${id}`, { signal }));
    if (run) {
      return run;
    }
    await pause(POLL_MS, signal);
    signal.throwIfAborted();
    return this.waitFor(id, signal);
  }

  private async cancel(id: string): Promise<void> {
    await this.ask(`api/jobs/${id}/cancel`, { method: "POST" }).catch(() => null);
  }

  private async whileUp<Answer>(work: () => Promise<Answer>): Promise<Answer> {
    try {
      return await work();
    } catch (error) {
      throw new GeneratorDownError(`ComfyUI at ${this.baseUrl} isn't ready: ${message(error)}`, error);
    }
  }

  private async askJson(path: string, call: Call): Promise<unknown> {
    const answer = await this.ask(path, call);
    return JSON.parse(answer.toString("utf8"));
  }

  private async ask(path: string, call: Call): Promise<Buffer> {
    const { method = "GET", body = null, signal, maxBytes = MAX_ANSWER_BYTES } = call;
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const response = await fetch(`${this.baseUrl}/${path}`, {
      method,
      body,
      redirect: "error",
      headers: typeof body === "string" ? { "content-type": "application/json" } : {},
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    const bytes = response.body ? await collectBytes(response.body, maxBytes) : Buffer.alloc(0);
    if (bytes === null) {
      throw new Error("ComfyUI sent too much.");
    }
    if (!response.ok) {
      throw new Error(`ComfyUI answered ${response.status}: ${bytes.toString("utf8", 0, 300)}`);
    }
    return bytes;
  }
}

function findFiles({ status, outputs }: Run): Outputs {
  if (status.status_str !== "success") {
    throw new Error(describeFailure(status.messages));
  }
  const files = Object.entries(outputs).flatMap(([node, output]) => {
    const file = findFile(output);
    return file ? [[node, file] as const] : [];
  });
  return new Map(files);
}

function findFile(output: z.infer<typeof outputSchema>): SavedFile | undefined {
  return Object.values(output)
    .flatMap((values): unknown[] => (Array.isArray(values) ? values : []))
    .map((value) => fileSchema.safeParse(value).data)
    .find((file) => file !== undefined);
}

function describeFailure(messages: Run["status"]["messages"]): string {
  const failure = messages
    .map(([, details]) => failureSchema.safeParse(details).data)
    .find((found) => found !== undefined);
  return failure ? `ComfyUI failed in ${failure.node_type}: ${failure.exception_message.trim()}` : "ComfyUI failed.";
}
