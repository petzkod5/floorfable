import type { CSSProperties } from "react";

type StyleWithVariables = CSSProperties & Record<`--${string}`, string>;

export function withVariable(name: `--${string}`, value: string): StyleWithVariables {
  return { [name]: value };
}
