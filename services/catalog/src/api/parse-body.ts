import { z } from "zod";

import { parseStorableJson } from "../storable.ts";
import { ApiError } from "./api-error.ts";

export function parseBody<Schema extends z.ZodType>(text: string, schema: Schema): z.output<Schema> {
  const result = schema.safeParse(readJson(text));
  if (!result.success) {
    throw new ApiError(400, z.prettifyError(result.error));
  }
  return result.data;
}

function readJson(text: string): unknown {
  try {
    return parseStorableJson(text);
  } catch {
    throw new ApiError(400, "The body must be JSON.");
  }
}
