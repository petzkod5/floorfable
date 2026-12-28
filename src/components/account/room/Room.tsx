"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { publicUrl } from "../../../lib/public-url.ts";
import { useMediaQuery } from "../../use-media-query.ts";
import { RoomFilm } from "./RoomFilm.tsx";
import { savesData } from "./saves-data.ts";
import { usePageLoaded } from "./use-page-loaded.ts";

const TALL_WINDOW = "(max-aspect-ratio: 4/5), (max-width: 480px)";
const LESS_MOTION = "(prefers-reduced-motion: reduce)";

export function Room(): ReactNode {
  const [isPaused, setIsPaused] = useState(false);
  const isTall = useMediaQuery(TALL_WINDOW);
  const prefersStill = useMediaQuery(LESS_MOTION);
  const isPageLoaded = usePageLoaded();
  const shape = isTall ? "tall" : "wide";

  return (
    <>
      <picture>
        <source media={TALL_WINDOW} srcSet={publicUrl("/sign-in/room-phone.webp")} />
        <img className="room" src={publicUrl("/sign-in/room.webp")} alt="" fetchPriority="high" />
      </picture>
      {isPageLoaded && !prefersStill && !savesData() && (
        <RoomFilm key={shape} shape={shape} isPaused={isPaused} onTogglePause={() => setIsPaused(!isPaused)} />
      )}
    </>
  );
}
