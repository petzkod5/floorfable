import { isNode } from "../json-ld.ts";
import type { JsonNode } from "../json-ld.ts";
import { NUMBER, UNIT } from "./grammar.ts";
import { isPlausible, readMeasured, straighten, toCm, unitNamed } from "./measure.ts";
import type { DefaultUnit, Measured, Unit } from "./measure.ts";

const USUAL_CEILING_CM = 250;
const METRE_CODES = new Map<string, Unit>([
  ["MTR", "m"],
  ["M", "m"],
]);
const QUANTITY = new RegExp(String.raw`^\s*(?<number>${NUMBER})\s*(?<unit>${UNIT})?\s*$`, "iu");

export function readQuantity(raw: unknown, fallback: DefaultUnit = "in", min?: number): number | null {
  const { value, unit } = readMeasure(raw);
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  const cm = toCm(value, unit ?? fallback);
  return isPlausible(cm, min) ? cm : null;
}

export function readHeight(raw: unknown, fallback: DefaultUnit = "in", min?: number): number | null {
  const stated = readQuantity(raw, fallback, min);
  if (stated === null || stated <= USUAL_CEILING_CM || !isNode(raw)) {
    return stated;
  }
  return readQuantity({ ...raw, value: undefined, maxValue: undefined }, fallback, min) ?? stated;
}

function readMeasure(raw: unknown): Measured {
  if (typeof raw === "number") {
    return { value: raw, unit: null };
  }
  if (typeof raw === "string") {
    return readMeasured(QUANTITY.exec(straighten(raw))?.groups);
  }
  return isNode(raw) ? readNode(raw) : { value: null, unit: null };
}

function readNode(node: JsonNode): Measured {
  const inner = node.value ?? node.maxValue ?? node.minValue;
  if (typeof inner !== "number" && typeof inner !== "string") {
    return { value: null, unit: null };
  }
  const code = node.unitCode ?? node.unitText;
  const unit = typeof code === "string" ? (METRE_CODES.get(code.toUpperCase()) ?? unitNamed(code)) : null;
  const measure = readMeasure(inner);
  return { value: measure.value, unit: unit ?? measure.unit };
}
