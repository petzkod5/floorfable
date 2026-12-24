import type { PaintColor } from "../../../lib/plan/paint/coats.ts";
import { CUT_EDGE, FOAM } from "../stage-colors.ts";

export function paintCursor(color: PaintColor): string {
  const roller = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" stroke-linejoin="round" stroke-linecap="round">
<path d="M21 8h6v8H14v5" fill="none" stroke="${FOAM}" stroke-width="5"/>
<path d="M21 8h6v8H14v5" fill="none" stroke="${CUT_EDGE}" stroke-width="2"/>
<rect x="2" y="3" width="20" height="10" rx="2.5" fill="${color ?? FOAM}" stroke="${FOAM}" stroke-width="4"/>
<rect x="2" y="3" width="20" height="10" rx="2.5" fill="${color ?? FOAM}" stroke="${CUT_EDGE}" stroke-width="1.75"/>
<rect x="11.5" y="21" width="5" height="9" rx="1.5" fill="${CUT_EDGE}" stroke="${FOAM}" stroke-width="1.5"/>
</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(roller)}") 3 8, pointer`;
}
