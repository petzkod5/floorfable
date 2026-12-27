import type { BetaTool } from "@anthropic-ai/sdk/resources/beta/messages";
import { z } from "zod";

import { ACTIONS } from "../../../lib/actions/perform.ts";
import { STUDIO_TOOLS } from "../../../lib/assistant/studio-tools.ts";

const inputSchema = z.looseObject({ type: z.literal("object") });

export const TOOLS: BetaTool[] = Object.entries({ ...ACTIONS, ...STUDIO_TOOLS }).map(
  ([name, { description, input }]) => ({
    name,
    description,
    input_schema: inputSchema.parse(z.toJSONSchema(input, { io: "input" })),
  }),
);
