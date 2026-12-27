import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import type { Design, DesignedPiece } from "./design.ts";
import { placeDesign } from "./place-design.ts";

export function withDesign(
  home: Home,
  { pieces, startOver }: Pick<Design, "pieces" | "startOver">,
): { home: Home; leftOut: DesignedPiece[] } {
  const { arrangements, refused } = placeDesign(home.house, pieces, { startOver, mayNudge: false });
  const floors = home.floors.map((floor) => {
    const arrangement = arrangements.get(floor.storey);
    return arrangement ? { ...floor, arrangement } : floor;
  });
  return { home: withContent(home, { ...home, floors }), leftOut: refused.map(({ piece }) => piece) };
}
