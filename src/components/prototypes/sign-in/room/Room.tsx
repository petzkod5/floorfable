import type { ReactNode } from "react";

import { usePrefersStill } from "../use-prefers-still.ts";
import { RoomFilm } from "./RoomFilm.tsx";
import { savesData } from "./saves-data.ts";
import { usePageLoaded } from "./use-page-loaded.ts";

import styles from "./room.module.css";

export function Room({ isPaused }: { isPaused: boolean }): ReactNode {
  const prefersStill = usePrefersStill();
  const isPageLoaded = usePageLoaded();

  return (
    <div className={styles["room"]} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet="/sign-in/room-phone.webp" />
        <img src="/sign-in/room.webp" alt="" fetchPriority="high" />
      </picture>
      {isPageLoaded && !prefersStill && !savesData() && <RoomFilm isPaused={isPaused} />}
    </div>
  );
}
