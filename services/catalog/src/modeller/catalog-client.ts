import { setTimeout as delay } from "node:timers/promises";

import { z } from "zod";

import { claimedSchema, doneSchema, renewedSchema } from "../model-contract.ts";
import type { DraftFiles } from "../models/check-files.ts";
import { JobLostError } from "../models/job-lost-error.ts";
import { storable } from "../storable.ts";

const jobSchema = claimedSchema.shape.jobs.element.extend({
  triedSeeds: z.array(z.number().int()).default([]),
});
const jobsSchema = z.object({ jobs: z.array(jobSchema) });

export type Job = z.infer<typeof jobSchema>;
export type DraftToSend = {
  generator: string;
  version: string;
  seed: number;
  settings: Readonly<Record<string, unknown>>;
  problems: readonly string[];
  files: DraftFiles | null;
};
export type Send = (request: Request) => Promise<Response>;

type Options = { baseUrl: string; token: string; send?: Send; retryMs?: number };
type Call<Answer> = { path: string; makeBody: () => string | FormData; schema: z.ZodType<Answer> };

const TIMEOUT_MS = 60_000;
const TRIES = 4;
const RETRY_MS = 2000;
const MAX_PROBLEMS = 20;
const MAX_PROBLEM_LENGTH = 200;
const MAX_REASON_LENGTH = 500;
const CONFLICT = 409;
const SERVER_FAULT = 500;

export class CatalogClient {
  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
  }

  async claim(limit: number): Promise<Job[]> {
    const { jobs } = await this.ask({
      path: "claim",
      makeBody: () => JSON.stringify({ limit }),
      schema: jobsSchema,
    });
    return jobs;
  }

  async renew({ id, token }: Job): Promise<void> {
    await this.ask({ path: `${id}/renew`, makeBody: () => JSON.stringify({ token }), schema: renewedSchema }, id);
  }

  async handIn({ id, token }: Job, { files, problems, ...facts }: DraftToSend): Promise<void> {
    const shortProblems = problems.slice(0, MAX_PROBLEMS).map((text) => clip(text, MAX_PROBLEM_LENGTH));
    const makeBody = (): FormData => {
      const form = new FormData();
      form.set("details", JSON.stringify({ ...facts, token, problems: shortProblems }));
      if (files) {
        form.set("shape", new Blob([new Uint8Array(files.shape)]), "shape.glb");
        form.set("texture", new Blob([new Uint8Array(files.texture)]), "texture.webp");
      }
      return form;
    };
    await this.ask({ path: `${id}/drafts`, makeBody, schema: doneSchema }, id);
  }

  async finish(job: Job): Promise<void> {
    await this.end(job, "finish");
  }

  async release(job: Job): Promise<void> {
    await this.end(job, "release");
  }

  async fail(job: Job, reason: string): Promise<void> {
    await this.end(job, "fail", { reason: clip(reason, MAX_REASON_LENGTH) });
  }

  private async end({ id, token }: Job, step: string, extra: Readonly<Record<string, string>> = {}): Promise<void> {
    const makeBody = (): string => JSON.stringify({ token, ...extra });
    await this.ask({ path: `${id}/${step}`, makeBody, schema: doneSchema }, id);
  }

  private async ask<Answer>(call: Call<Answer>, jobId = ""): Promise<Answer> {
    const response = await this.sendUntilAnswered(call, TRIES);
    if (response.status === CONFLICT) {
      throw new JobLostError(jobId);
    }
    if (!response.ok) {
      const answer = clip(await response.text(), MAX_PROBLEM_LENGTH);
      throw new Error(`The catalog refused ${call.path} with ${response.status}: ${answer}`);
    }
    return call.schema.parse(await response.json());
  }

  private async sendUntilAnswered(call: Call<unknown>, triesLeft: number): Promise<Response> {
    const { retryMs = RETRY_MS } = this.options;
    const isLast = triesLeft <= 1;
    try {
      const response = await this.sendOnce(call);
      if (response.status < SERVER_FAULT || isLast) {
        return response;
      }
    } catch (error) {
      if (isLast) {
        throw new Error("The catalog can't be reached.", { cause: error });
      }
    }
    await delay(retryMs * 2 ** (TRIES - triesLeft));
    return this.sendUntilAnswered(call, triesLeft - 1);
  }

  private async sendOnce({ path, makeBody }: Call<unknown>): Promise<Response> {
    const { baseUrl, token, send = fetch } = this.options;
    const request = new Request(`${baseUrl}/v1/models/jobs/${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: makeBody(),
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return send(request);
  }
}

function clip(text: string, length: number): string {
  return storable(storable(text).slice(0, length));
}
