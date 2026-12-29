import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { GlassMarks } from "../../../lib/glass-marks.ts";
import type { DraftModel } from "./draft-model.ts";
import type { Angles, ModelDrawer } from "./model-drawer.ts";

type ModelPictureProps = {
  drawer: ModelDrawer;
  model: DraftModel;
  quarterTurns: number;
  glass: GlassMarks;
  angles: Angles;
  size: { width: number; height: number };
};

export function ModelPicture({ drawer, model, quarterTurns, glass, angles, size }: ModelPictureProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current) {
      model.paintable?.show(glass.marked);
      drawer.draw(canvas.current, model, { quarterTurns, angles });
    }
  }, [drawer, model, quarterTurns, glass, angles]);

  return <canvas ref={canvas} width={size.width} height={size.height} aria-hidden="true" />;
}
