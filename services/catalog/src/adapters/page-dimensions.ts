import type { DefaultUnit } from "../dimensions/measure.ts";
import { readHeight, readQuantity } from "../dimensions/quantity.ts";
import { orient } from "../dimensions/shape.ts";
import type { Shape } from "../dimensions/shape.ts";
import type { JsonNode } from "../json-ld.ts";
import { hasAnyDimension } from "../size.ts";
import type { Dimensions } from "../size.ts";
import { nodesOf, textIn } from "./page-nodes.ts";

export type Reading = { unit: DefaultUnit; shape: Shape };

export function dimensionsOf(node: JsonNode, { unit, shape }: Reading): Dimensions | null {
  const sideNamed = (label: string, min?: number, read = readQuantity): number | null =>
    firstSize([node[label], ...propertiesNamed(node, label)], (value) => read(value, unit, min));
  const { width, depth } = orient(
    { width: sideNamed("width"), depth: sideNamed("depth", shape.minDepthCm), length: sideNamed("length") },
    shape,
  );
  const size = { widthCm: width, depthCm: depth, heightCm: sideNamed("height", shape.minHeightCm, readHeight) };
  return hasAnyDimension(size) ? size : null;
}

function firstSize(values: readonly unknown[], read: (value: unknown) => number | null): number | null {
  for (const value of values) {
    const cm = read(value);
    if (cm !== null) {
      return cm;
    }
  }
  return null;
}

function propertiesNamed(node: JsonNode, label: string): unknown[] {
  return nodesOf(node.additionalProperty)
    .filter(
      ({ name }) =>
        textIn(name)
          ?.toLowerCase()
          .replace(/^overall /u, "") === label,
    )
    .map(({ value }) => value);
}
