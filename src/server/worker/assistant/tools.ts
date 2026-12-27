import { z } from "zod";

import { ACTIONS } from "../../../lib/actions/perform.ts";
import { STUDIO_TOOLS } from "../../../lib/assistant/studio-tools.ts";
import type { ClaudeTool } from "../../ai/talk.ts";

const inputSchema = z.looseObject({ type: z.literal("object") });

export const TOOLS: ClaudeTool[] = Object.entries({ ...ACTIONS, ...STUDIO_TOOLS }).map(
  ([name, { description, input }]) => ({
    name,
    description,
    input_schema: inputSchema.parse(z.toJSONSchema(input, { io: "input" })),
  }),
);
