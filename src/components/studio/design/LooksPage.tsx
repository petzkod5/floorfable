import type { ReactNode } from "react";

import { COLORS, MATERIALS } from "../../../lib/design/taste.ts";
import { ChoiceList } from "./ChoiceList.tsx";
import type { PageProps } from "./page-props.ts";

export function LooksPage({ taste: { colors, materials }, change }: PageProps): ReactNode {
  return (
    <>
      <ChoiceList
        label="Colors you like"
        options={COLORS}
        chosen={colors}
        onChange={(next) => change({ colors: next })}
      />
      <ChoiceList
        label="Materials you like"
        options={MATERIALS}
        chosen={materials}
        onChange={(next) => change({ materials: next })}
      />
    </>
  );
}
