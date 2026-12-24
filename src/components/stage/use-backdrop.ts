import { use, useMemo } from "react";
import type { RefObject } from "react";
import type { Color } from "three";

import { beforeFilm } from "./effects/before-film.ts";
import { StageLookContext } from "./stage-look.ts";
import { useEasingColor } from "./use-easing-color.ts";

type Backdrop = { above: Color; easing: RefObject<Color> };

export function useBackdrop(sky: Color | null): Backdrop {
  const { backdrop, followsSky } = use(StageLookContext);
  const above = useMemo(() => (followsSky && sky ? sky : beforeFilm(backdrop)), [followsSky, sky, backdrop]);
  return { above, easing: useEasingColor(above) };
}
