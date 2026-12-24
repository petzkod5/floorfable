"use client";

import { useCallback, useState } from "react";
import type { ReactNode } from "react";

import { DoorwayPage } from "./DoorwayPage.tsx";
import { DrawingPage } from "./DrawingPage.tsx";
import { PauseButton } from "./PauseButton.tsx";
import { PROTOTYPE_NAMES } from "./prototype-names.ts";
import type { PrototypeName } from "./prototype-names.ts";
import { SunlightPage } from "./SunlightPage.tsx";
import { Switcher } from "./Switcher.tsx";
import { useNumberKeys } from "./use-number-keys.ts";

import styles from "./pages.module.css";

const PAGES = { drawing: DrawingPage, sunlight: SunlightPage, doorway: DoorwayPage };

export function SignInPrototypes({ first }: { first: PrototypeName }): ReactNode {
  const [shown, setShown] = useState(first);
  const [isPaused, setIsPaused] = useState(false);
  const Page = PAGES[shown];

  const show = useCallback((name: PrototypeName) => {
    setShown(name);
    history.replaceState(null, "", `?show=${name}`);
  }, []);
  useNumberKeys(PROTOTYPE_NAMES, show);

  return (
    <div className={styles["page"]}>
      <Switcher shown={shown} onShow={show} />
      <Page isPaused={isPaused} />
      <PauseButton isPaused={isPaused} onToggle={() => setIsPaused(!isPaused)} />
    </div>
  );
}
