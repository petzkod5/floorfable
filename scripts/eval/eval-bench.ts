import { findLevel } from "../../src/lib/actions/find.ts";
import type { ActionResult, Wanted } from "../../src/lib/assistant/conversation.ts";
import { runAction } from "../../src/lib/assistant/run-action.ts";
import { isStudioTool, STUDIO_TOOLS } from "../../src/lib/assistant/studio-tools.ts";
import { answerWith, refuseWith } from "../../src/lib/assistant/tool-answer.ts";
import type { ToolAnswer } from "../../src/lib/assistant/tool-answer.ts";
import type { OpenHome } from "../../src/lib/home/home.ts";
import { createStarterHome } from "../../src/lib/home/starter-home.ts";
import { drawPlan } from "../../src/server/mcp/draw-plan.ts";

const NOT_HERE = "That doesn't work at the moment. Go on without it.";

export class EvalBench {
  opened: OpenHome = { home: createStarterHome(), view: { units: "m", sun: { on: false, settings: null } } };

  async perform({ id, name, input }: Wanted): Promise<ActionResult> {
    if (name === "look-at-plan") {
      return { id, ...(await this.#lookAtPlan(input)) };
    }
    if (isStudioTool(name)) {
      return { id, ...refuseWith("Couldn't do one of the steps", NOT_HERE) };
    }
    const { answer, changed } = runAction(this.opened, name, input);
    this.opened = changed?.opened ?? this.opened;
    return { id, ...answer };
  }

  async #lookAtPlan(input: unknown): Promise<ToolAnswer> {
    const { floor } = STUDIO_TOOLS["look-at-plan"].input.parse(input);
    const found = findLevel(this.opened.home, floor);
    if (found.refusal) {
      return refuseWith("Couldn't find that floor", found.refusal.message);
    }
    const { png, legend } = await drawPlan(this.opened, found.level);
    const looked = answerWith("looked", `Looked at the plan of ${found.level.name}`, legend);
    return { ...looked, picture: png.toString("base64") };
  }
}
