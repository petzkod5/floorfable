import type { CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";

import { ACTIONS, performAction } from "../../lib/actions/perform.ts";
import type { OpenHome } from "../../lib/home/home.ts";
import { changeOwn, fableInput, openOwn, refuseMissing, revisionInput } from "./own-fable.ts";
import type { Done, Edit } from "./own-fable.ts";
import { answerCall, defineTool, refuseCall } from "./tool.ts";
import type { Tool } from "./tool.ts";

type Call = { name: string; input: unknown };
type Action = (typeof ACTIONS)[keyof typeof ACTIONS];

const MOST_AT_ONCE = 50;

const changeNames = Object.entries(ACTIONS).flatMap(([name, { kind }]) => (kind === "change" ? [name] : []));
const anyInput = z.record(z.string(), z.unknown()).describe("What the action needs.");
const stepInput = z.strictObject({ name: z.enum(changeNames), input: anyInput });

export const ACTION_TOOLS: Tool[] = Object.entries(ACTIONS).map(([name, action]) =>
  action.kind === "look" ? lookTool(name, action) : changeTool(name, action),
);

export const changeFableTool = defineTool(
  {
    name: "change-fable",
    description: `Does several changes to one Fable in one go, all or none: if one is refused, nothing is saved. Use it to furnish a room or to build a floor. Each change is one of ${changeNames.join(", ")}, with the same input as the tool of that name.`,
    kind: "change",
    marks: { isDestructive: true },
    input: z.strictObject({
      fable: fableInput,
      revision: revisionInput,
      actions: z.array(stepInput).min(1).max(MOST_AT_ONCE),
    }),
  },
  async (caller, { actions, ...address }) => changeOwn(caller, address, (opened) => performAll(opened, actions)),
);

function lookTool(name: string, { description, input }: Action): Tool {
  return defineTool(
    {
      name,
      description: `${description} The answer has the revision that a change needs.`,
      kind: "look",
      input: z.strictObject({ fable: fableInput, input }),
    },
    async (caller, { fable, input: wanted }) => {
      const own = await openOwn(caller, fable);
      if (!own) {
        return refuseMissing();
      }
      const outcome = performAction(own.opened, name, wanted);
      return outcome.kind === "answered"
        ? answerCall({ fable: own.id, revision: own.revision, answer: outcome.answer })
        : refuseOutcome(outcome.kind === "refused" ? outcome.refusal : null);
    },
  );
}

function changeTool(name: string, { description, input, isDestructive = false }: Action): Tool {
  return defineTool(
    {
      name,
      description,
      kind: "change",
      marks: { isDestructive },
      input: z.strictObject({ fable: fableInput, revision: revisionInput, input }),
    },
    async (caller, { input: wanted, ...address }) =>
      changeOwn(caller, address, (opened) => performAll(opened, [{ name, input: wanted }])),
  );
}

function performAll(before: OpenHome, calls: Call[]): Edit {
  let opened = before;
  const done: Done[] = [];
  for (const [index, { name, input }] of calls.entries()) {
    const outcome = performAction(opened, name, input);
    if (outcome.kind !== "changed") {
      const position = calls.length > 1 ? { action: index + 1, name } : {};
      return { refusal: refuseOutcome(outcome.kind === "refused" ? outcome.refusal : null, position) };
    }
    const { change, hasEffect } = outcome;
    ({ opened } = outcome);
    const { words, ids } = change;
    done.push({ words: hasEffect ? words : `${words} (it was so already)`, ids });
  }
  return { refusal: null, opened, done };
}

function refuseOutcome(refusal: { message: string; inTheWay: object | null } | null, position = {}): CallToolResult {
  return refusal
    ? refuseCall(refusal.message, { ...position, inTheWay: refusal.inTheWay, saved: "nothing" })
    : refuseCall("That action doesn't fit here.", { ...position, saved: "nothing" });
}
