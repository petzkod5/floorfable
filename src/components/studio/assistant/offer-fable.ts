import { answerWith, refuseWith } from "../../../lib/assistant/tool-answer.ts";
import type { ToolAnswer } from "../../../lib/assistant/tool-answer.ts";
import type { FableSummary } from "../../../lib/fable.ts";
import { shorten } from "../../../lib/home/tidy.ts";
import { requestFables } from "../../fables/fables-api.ts";
import type { Bench } from "./bench.ts";

const PATIENCE_MS = 30_000;

export async function listFables(bench: Bench): Promise<ToolAnswer> {
  const fables = await fablesOf(bench);
  const listed = fables.map(({ id, title, updatedAt }) => ({ id, title: shorten(title), updatedAt }));
  return answerWith("looked", "Looked at the list of Fables", { fables: listed });
}

export async function offerFable(
  kind: "open" | "delete",
  { fable: id }: { fable: string },
  bench: Bench,
): Promise<ToolAnswer> {
  const fables = await fablesOf(bench);
  const fable = fables.find((one) => one.id === id);
  bench.signal.throwIfAborted();
  if (!fable) {
    return refuseWith("Couldn't find that Fable", "There's no Fable with that id. Look at list-fables.");
  }
  bench.offer({ kind, fable: id, name: fable.title });
  return answerWith("done", `Offered to ${kind} ${fable.title}`, {
    shown: `A button. Nothing has been ${kind === "open" ? "opened" : "deleted"}. The person decides.`,
  });
}

async function fablesOf({ ownerId, signal }: Bench): Promise<FableSummary[]> {
  return requestFables(ownerId, AbortSignal.any([signal, AbortSignal.timeout(PATIENCE_MS)]));
}
