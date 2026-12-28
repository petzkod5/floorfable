import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { DraftModel } from "./draft-model.ts";
import type { Angles, ModelDrawer } from "./model-drawer.ts";

type ModelPictureProps = {
  drawer: ModelDrawer;
  model: DraftModel;
  quarterTurns: number;
  angles: Angles;
  size: { width: number; height: number };
};

export function ModelPicture({ drawer, model, quarterTurns, angles, size }: ModelPictureProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current) {
      drawer.draw(canvas.current, model, { quarterTurns, angles });
    }
  }, [drawer, model, quarterTurns, angles]);

  return <canvas ref={canvas} width={size.width} height={size.height} aria-hidden="true" />;
}
