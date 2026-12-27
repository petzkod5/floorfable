import type { MessageReply, Unreported } from "../../../lib/assistant/conversation.ts";
import { requestStop } from "./assistant-api.ts";
import { patiently } from "./run-message.ts";

export type RunKind = "new" | "resumed" | "elsewhere";
export type Run = {
  id: string;
  kind: RunKind;
  fable: string | null;
  controller: AbortController;
  begun: Promise<MessageReply>;
  unreported: Unreported;
};

const LONGEST_STOP_MS = 60_000;

export function startRun(
  { id, kind, fable }: Pick<Run, "id" | "kind" | "fable">,
  begin: (run: Omit<Run, "begun">) => Promise<MessageReply>,
): Run {
  const run = {
    id,
    kind,
    fable,
    controller: new AbortController(),
    unreported: { round: 0, steps: [] },
  };
  return Object.assign(run, { begun: begin(run) });
}

export async function stopOnServer({ id, unreported }: Run, ownerId: string): Promise<MessageReply> {
  const signal = AbortSignal.timeout(LONGEST_STOP_MS);
  const asker = { ownerId, signal };
  return patiently(async () => requestStop(id, unreported, asker), { signal });
}

export async function hasReachedServer(run: Run): Promise<boolean> {
  try {
    await run.begun;
    return true;
  } catch {
    return false;
  }
}
