import type { ReactNode } from "react";

import { formatClock } from "../../sun/day-format.ts";
import { Glyph } from "../shared/Glyph.tsx";
import { TimeSlider } from "../shared/TimeSlider.tsx";
import type { Prototype } from "../shared/use-prototype.ts";

import styles from "./live-plan.module.css";

export function Tools({ prototype }: { prototype: Prototype }): ReactNode {
  const { sun, isSunny, setSunny, isFurnished, setFurnished, booth, arrangement, setArrangement } = prototype;
  return (
    <div className={styles["tools"]}>
      <button type="button" aria-pressed={isSunny} onClick={() => setSunny(!isSunny)}>
        <Glyph name="sun" size={16} /> {isSunny ? formatClock(sun.minutes) : "Even light"}
      </button>
      <TimeSlider prototype={prototype} />
      <button type="button" aria-pressed={isFurnished} onClick={() => setFurnished(!isFurnished)}>
        <Glyph name="sofa" size={16} /> Furniture
      </button>
      {arrangement && (
        <button type="button" onClick={() => setArrangement(null)}>
          <Glyph name="undo" size={16} /> Put it all back
        </button>
      )}
      <button type="button" onClick={() => booth.current?.takePhoto()}>
        <Glyph name="camera" size={16} /> Photo
      </button>
    </div>
  );
}
