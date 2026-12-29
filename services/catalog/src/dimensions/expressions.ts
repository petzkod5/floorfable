import { itemAt } from "../item-at.ts";
import { isAboutAPart, labelNamed, METRIC_UNIT, NOT_CSS, NUMBER, textBefore, UNIT, UNIT_WORD } from "./grammar.ts";
import type { Label } from "./grammar.ts";
import { toCm, toNumber, unitNamed } from "./measure.ts";
import type { Unit } from "./measure.ts";
import { mentionsFor, orient } from "./shape.ts";
import type { Mentions, Shape, Side } from "./shape.ts";

type Part = { value: number; unit: Unit | null; label: Label | null };
type LabelledSize = { label: Label; cm: number };
type Expression = { end: number; isPart: boolean; parts: readonly Part[]; unit: Unit | null };

const LABEL = String.raw`width|wide|depth|deep|height|high|tall|length|long|diameter|diam|dia|w|d|h|l`;
const PART = String.raw`(?:(?<before>${LABEL})\b\.?\s*[:=]?\s*)?(?<number>${NUMBER})${NOT_CSS}\s*(?<unit>${UNIT})?\s*(?:(?<after>${LABEL})\b)?`;
const UNNAMED_PART = PART.replaceAll(/\(\?<\w+>/gu, "(?:");
const UNIT_AT_END = String.raw`[ ,([]*(?:in\s+(?=${METRIC_UNIT}))?(?!in [a-z])(?<endUnit>${UNIT_WORD})(?!\s*[:=])`;
const EXPRESSION = new RegExp(
  String.raw`(?<![\w.])(?<sides>${UNNAMED_PART}(?:\s*x\s*${UNNAMED_PART}){1,2})(?![\w%])(?:${UNIT_AT_END})?`,
  "giu",
);
const SAME_SIZE_AGAIN = /^ *[)\]]? *[([/|,;=–-]? *$/u;
const ONE_PART = new RegExp(`^${PART}$`, "iu");
const AXIS = "width|depth|height|length|w|d|h|l";
const ORDER_HEADER = new RegExp(
  String.raw`\b(?<first>${AXIS})\s*x\s*(?<second>${AXIS})(?:\s*x\s*(?<third>${AXIS}))?\b[^\d\n]{0,12}$`,
  "iu",
);
const UNIT_HEADER = /\b(?:inch(?:es)?|in|cm|mm)\b(?=[^()\n]{0,3}\)\s*:?\s*$)|\b(?:cm|mm)\b(?=\s*:\s*$)/iu;

export function readExpressions(text: string, shape: Shape): Record<Side, Mentions> {
  const mentions = mentionsFor(shape);
  let previous: Expression | null = null;
  for (const match of text.matchAll(EXPRESSION)) {
    const expression = readExpression(text, match, previous);
    if (!expression.isPart) {
      addSizes(mentions, readSizes(expression, shape));
    }
    previous = expression;
  }
  return mentions;
}

function readExpression(
  text: string,
  { 0: whole, index, groups }: RegExpExecArray,
  previous: Expression | null,
): Expression {
  const before = textBefore(text, index);
  const repeated = previous && SAME_SIZE_AGAIN.test(text.slice(previous.end, index)) ? previous : null;
  const parts = labelByHeader(readParts(groups?.sides ?? ""), before);
  return {
    end: index + whole.length,
    isPart: repeated?.isPart ?? isAboutAPart(before),
    parts: repeated ? labelLike(repeated.parts, parts) : parts,
    unit: unitNamed(groups?.endUnit) ?? unitInHeader(before),
  };
}

function unitInHeader(before: string): Unit | null {
  return unitNamed(UNIT_HEADER.exec(before)?.[0]);
}

function labelLike(labelled: readonly Part[], parts: readonly Part[]): readonly Part[] {
  const fits = labelled.length === parts.length && labelled.every(({ label }) => label);
  return fits && !parts.some(({ label }) => label)
    ? parts.map((part, index) => ({ ...part, label: itemAt(labelled, index).label }))
    : parts;
}

function addSizes(mentions: Record<Side, Mentions>, sizes: Record<Side, number | null> | null): void {
  if (sizes) {
    mentions.width.add(sizes.width);
    mentions.depth.add(sizes.depth);
    mentions.height.add(sizes.height);
  }
}

function readSizes({ parts, unit: sharedUnit }: Expression, shape: Shape): Record<Side, number | null> | null {
  const unit = parts.find((part) => part.unit)?.unit ?? sharedUnit;
  const labelled = parts.flatMap(({ value, unit: own, label }): LabelledSize[] =>
    label ? [{ label, cm: toCm(value, own ?? unit ?? "in") }] : [],
  );
  if (parts.length === 0) {
    return null;
  }
  if (labelled.length === parts.length) {
    return fromLabels(labelled, shape);
  }
  if (labelled.length > 0 || !unit) {
    return null;
  }
  return fromOrder(
    parts.map(({ value, unit: own }) => toCm(value, own ?? unit)),
    shape,
  );
}

function readParts(expression: string): Part[] {
  const pieces = expression.split(/\s*x\s*/iu);
  const parts = pieces.flatMap((piece): Part[] => {
    const groups = ONE_PART.exec(piece.trim())?.groups;
    const value = toNumber(groups?.number ?? "");
    return value === null
      ? []
      : [{ value, unit: unitNamed(groups?.unit), label: labelNamed(groups?.after ?? groups?.before) }];
  });
  return parts.length === pieces.length ? parts : [];
}

function labelByHeader(parts: Part[], before: string): Part[] {
  const groups = ORDER_HEADER.exec(before)?.groups ?? {};
  const order = [groups.first, groups.second, groups.third].filter((word) => word !== undefined);
  if (order.length !== parts.length || parts.some(({ label }) => label)) {
    return parts;
  }
  return parts.map((part, index) => ({ ...part, label: labelNamed(order[index]) }));
}

function fromLabels(sizes: readonly LabelledSize[], shape: Shape): Record<Side, number | null> {
  const sizeOf = (wanted: Label): number | null => sizes.find(({ label }) => label === wanted)?.cm ?? null;
  const { width, depth } = orient({ width: sizeOf("w"), depth: sizeOf("d"), length: sizeOf("l") }, shape);
  const round = sizeOf("round");
  return { width: width ?? round, depth: depth ?? round, height: sizeOf("h") };
}

function fromOrder(sizes: readonly number[], { lengthwise = false }: Shape): Record<Side, number | null> {
  const [first, second] = [itemAt(sizes, 0), itemAt(sizes, 1)];
  const height = sizes[2] ?? null;
  const [shorter, longer] = [Math.min(first, second), Math.max(first, second)];
  if (lengthwise) {
    return { width: shorter, depth: longer, height };
  }
  return height === null ? { width: longer, depth: shorter, height } : { width: first, depth: second, height };
}
