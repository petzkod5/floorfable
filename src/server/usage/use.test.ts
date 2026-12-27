import { describe, expect, it } from "vitest";
import { z } from "zod";

import { usageSchema } from "./use.ts";

function mayHoldText(schema: object): boolean {
  const { type, format, additionalProperties } = z
    .object({ type: z.unknown(), format: z.unknown(), additionalProperties: z.unknown() })
    .partial()
    .parse({ ...schema });
  const isFixed = "enum" in schema || "const" in schema || format === "uuid";
  const isOpen = type === "object" && additionalProperties !== false;
  const parts: unknown[] = Object.values(schema);
  const inside = parts.filter((part) => typeof part === "object" && part !== null);
  return isOpen || (type === "string" && !isFixed) || inside.some((part) => mayHoldText(part));
}

describe("what may be recorded about use", () => {
  it("is only numbers, ids, yes or no, and words from fixed lists", () => {
    const withTitle = z.toJSONSchema(z.strictObject({ title: z.string() }));

    expect(mayHoldText(withTitle)).toBe(true);
    expect(mayHoldText(z.toJSONSchema(usageSchema))).toBe(false);
  });
});
