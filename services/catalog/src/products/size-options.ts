import { loneMeasure } from "../dimensions/lone-measure.ts";
import type { DefaultUnit } from "../dimensions/measure.ts";
import { parseDimensions } from "../dimensions/parse.ts";
import type { Shape } from "../dimensions/shape.ts";
import { hasAnyDimension, mergeDimensions, noDimensions } from "../size.ts";
import type { Dimensions } from "../size.ts";
import { readOptionName, textAboutEachSize } from "./option-name.ts";
import type { OptionName } from "./option-name.ts";

type SizedOption = { title: string | null; stated?: Dimensions | null | undefined; ownText?: string };

type SizeContext = {
  text: string;
  productSize?: Dimensions | null | undefined;
  unit: DefaultUnit;
  shape: Shape;
};

type Comparison = { several: boolean; differentPieces: boolean; about: ReadonlyMap<string, string>; whole: Dimensions };
type Sighting = {
  stated: Dimensions | null;
  inName: Dimensions | null;
  loneWidth: Dimensions | null;
  inOwnText: Dimensions | null;
};

export function sizeOptions(options: readonly SizedOption[], context: SizeContext): Dimensions[] {
  const named = options.map((option) => ({ option, name: readOptionName(option.title) }));
  const comparison = compare(
    named.map(({ name }) => name),
    context,
  );
  return named.map(({ option, name }) => {
    const sighting = look(option, context);
    return comparison.several
      ? sizeAmongSeveral(sighting, name, { comparison, context })
      : mergeDimensions(sighting.stated, sighting.inName, sighting.inOwnText, comparison.whole, sighting.loneWidth);
  });
}

function compare(names: readonly OptionName[], { text, productSize, unit, shape }: SizeContext): Comparison {
  const several = new Set(names.map(({ tokens }) => tokens.join("x"))).size > 1;
  const sizes = new Set(names.flatMap(({ tokens }) => tokens));
  return {
    several,
    differentPieces: several && new Set(names.map(({ piece }) => piece)).size > 1,
    about: several ? textAboutEachSize(text, sizes) : new Map(),
    whole: mergeDimensions(productSize, parseDimensions(text, unit, shape)),
  };
}

function look({ title, stated, ownText = "" }: SizedOption, { unit, shape }: SizeContext): Sighting {
  const name = title ?? "";
  const lone = shape.lengthwise === true ? null : loneMeasure(name);
  return {
    stated: stated && hasAnyDimension(stated) ? stated : null,
    inName: parseDimensions(name, unit, shape),
    loneWidth: lone === null ? null : { ...noDimensions(), widthCm: lone },
    inOwnText: parseDimensions(ownText, unit, shape),
  };
}

function sizeAmongSeveral(
  { stated, inName, loneWidth, inOwnText }: Sighting,
  { tokens }: OptionName,
  { comparison, context }: { comparison: Comparison; context: SizeContext },
): Dimensions {
  const [onlySize, ...otherSizes] = tokens;
  const about = onlySize !== undefined && otherSizes.length === 0 ? comparison.about.get(onlySize) : undefined;
  return mergeDimensions(
    stated,
    inName,
    loneWidth,
    inOwnText,
    about === undefined ? null : parseDimensions(about, context.unit, context.shape),
    sharedByAll(comparison, context.shape),
  );
}

function sharedByAll({ differentPieces, whole }: Comparison, { lengthwise = false }: Shape): Dimensions | null {
  return differentPieces
    ? null
    : { widthCm: null, depthCm: lengthwise ? null : whole.depthCm, heightCm: whole.heightCm };
}
