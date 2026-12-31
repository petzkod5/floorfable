import type { CallToolResult } from "@modelcontextprotocol/server";
import type { z } from "zod";

import type { SignedInUser } from "../people.ts";

export type Caller = { user: SignedInUser; mayChange: boolean };
export type Marks = { isDestructive?: boolean; costsMoney?: boolean; asksOthers?: boolean; isRepeatable?: boolean };
type Facts<Schema extends z.ZodType> = {
  name: string;
  description: string;
  kind: "look" | "change";
  marks?: Marks;
  input: Schema;
};
export type Tool = Facts<z.ZodType> & { run: (caller: Caller, input: unknown) => Promise<CallToolResult> };

const COSTS_MONEY = " This costs the people who run Floorfable money, so ask the person before you use it.";
const LOOK_ONLY = "This app may only look. To change something, the person has to connect it again and allow changes.";

export function defineTool<Schema extends z.ZodType>(
  facts: Facts<Schema>,
  run: (caller: Caller, input: z.output<Schema>) => Promise<CallToolResult>,
): Tool {
  const { kind, marks, input: schema } = facts;
  return {
    ...facts,
    description: marks?.costsMoney === true ? facts.description + COSTS_MONEY : facts.description,
    run: async (caller, input) => {
      if (kind === "change" && !caller.mayChange) {
        return refuseCall(LOOK_ONLY);
      }
      const { data, error } = schema.safeParse(input);
      return error ? refuseCall(`That input is wrong. ${error.issues[0]?.message ?? ""}`) : run(caller, data);
    },
  };
}

export function answerCall(answer: object): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(answer) }] };
}

export function refuseCall(why: string, more: object = {}): CallToolResult {
  return { isError: true, content: [{ type: "text", text: JSON.stringify({ refused: why, ...more }) }] };
}
