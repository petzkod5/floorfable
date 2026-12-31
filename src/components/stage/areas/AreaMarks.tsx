import type { ReactNode } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { pointsOf } from "../plan/shapes.ts";
import { cornersOfDraft } from "./areas.ts";
import type { AreaDraft, AreaOnPlan, Areas } from "./areas.ts";
import type { AreaKeys } from "./use-area-keys.ts";

type AreaMarksProps = { areas: Areas; draft: AreaDraft | null; keys: AreaKeys; pixelsPerMeter: number };
type CornersProps = Omit<AreaMarksProps, "draft"> & { area: AreaOnPlan; corners: Spot[] };

const HANDLE = 7;

export function AreaMarks({ areas, draft, keys, pixelsPerMeter }: AreaMarksProps): ReactNode {
  const { all, chosen, onChoose } = areas;
  return all.map((area) => (
    <g key={area.id}>
      <polygon
        className={area === chosen ? "area-mark chosen" : "area-mark"}
        data-area={area.id}
        role="button"
        tabIndex={0}
        aria-pressed={area === chosen}
        aria-label={area.name}
        points={pointsOf(shownCorners(area, draft))}
        onFocus={() => onChoose(area.id)}
        onBlur={() => keys.settle()}
        onKeyDown={(event) => keys.press(event, { area, corner: null })}
      />
      {area === chosen && (
        <AreaCorners
          areas={areas}
          area={area}
          corners={shownCorners(area, draft)}
          keys={keys}
          pixelsPerMeter={pixelsPerMeter}
        />
      )}
    </g>
  ));
}

function shownCorners(area: AreaOnPlan, draft: AreaDraft | null): Spot[] {
  const drawn = draft && draft.kind !== "new" && draft.area === area.id ? cornersOfDraft(draft, [area]) : [];
  return drawn.length === area.corners.length ? drawn : area.corners;
}

function AreaCorners({ areas, area, corners, keys, pixelsPerMeter }: CornersProps): ReactNode {
  const { corner: chosen, onChoose } = areas;
  const { id } = area;
  return withKeys(corners, () => "corner").map(({ key, item: { x, z } }, index) => (
    <circle
      key={key}
      className={index === chosen ? "area-corner chosen" : "area-corner"}
      data-area={id}
      data-corner={index}
      role="button"
      tabIndex={0}
      aria-pressed={index === chosen}
      aria-label={`Corner ${index + 1} of ${corners.length}`}
      cx={x}
      cy={z}
      r={HANDLE / pixelsPerMeter}
      onFocus={() => onChoose(id, index)}
      onBlur={() => keys.settle()}
      onKeyDown={(event) => keys.press(event, { area, corner: index })}
    />
  ));
}
