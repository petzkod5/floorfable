import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { Graphics } from "./graphics.ts";

const AFTER_ALL_OTHERS = 3;

export function ArrivalWatch({ onShow }: Pick<Graphics, "onShow">): ReactNode {
  const isDrawn = useRef(false);

  useFrame(() => {
    if (!isDrawn.current) {
      isDrawn.current = true;
      onShow(true);
    }
  }, AFTER_ALL_OTHERS);
  useEffect(() => () => onShow(false), [onShow]);

  return null;
}
