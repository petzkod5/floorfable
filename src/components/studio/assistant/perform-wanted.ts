import type { ActionResult, Wanted } from "../../../lib/assistant/conversation.ts";
import { refuseAfterError, runAction } from "../../../lib/assistant/run-action.ts";
import { isStudioTool } from "../../../lib/assistant/studio-tools.ts";
import type { ToolAnswer } from "../../../lib/assistant/tool-answer.ts";
import { AppError } from "../../app-error.ts";
import type { Bench } from "./bench.ts";
import { runStudioTool } from "./run-studio-tool.ts";

export async function performWanted({ id, name, input }: Wanted, bench: Bench): Promise<ActionResult> {
  try {
    const answer = isStudioTool(name) ? await runStudioTool(name, input, bench) : act(name, input, bench);
    return { id, ...answer };
  } catch (error) {
    bench.signal.throwIfAborted();
    return { id, ...refuseAfterError(name, explain(error)) };
  }
}

function act(name: string, input: unknown, bench: Bench): ToolAnswer {
  const { answer, changed } = runAction(bench.opened(), name, input);
  if (changed) {
    bench.take(bench.message, changed.opened, changed.change);
  }
  return answer;
}

function explain(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "Something went wrong in the app. Try it another way, or tell the person.";
}
