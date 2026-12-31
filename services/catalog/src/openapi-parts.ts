import { z } from "zod";

export type Json = Record<string, unknown>;

export const FAILURES = {
  400: answer("Error", "The request isn't right."),
  401: answer("Error", "The token is missing or wrong."),
};

export function answer(schema: string, description: string): Json {
  return {
    description,
    content: { "application/json": { schema: { $ref: `#/components/schemas/${schema}` } } },
  };
}

export function toSchema(schema: z.ZodType, io: "input" | "output" = "output"): z.core.JSONSchema.BaseSchema {
  const { $schema: _, ...rest } = z.toJSONSchema(schema, { io, unrepresentable: "any" });
  return rest;
}
