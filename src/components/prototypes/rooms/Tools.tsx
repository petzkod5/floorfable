import type { ReactNode } from "react";

import { formatClock } from "../../sun/day-format.ts";
import { Glyph } from "../shared/Glyph.tsx";
import { TimeSlider } from "../shared/TimeSlider.tsx";
import type { Prototype } from "../shared/use-prototype.ts";

import styles from "./rooms.module.css";

export function Tools({ prototype }: { prototype: Prototype }): ReactNode {
  const { isSunny, setSunny, sun, isFurnished, setFurnished, isWalking, leave, booth } = prototype;
  return (
    <div className={styles["tools"]}>
      {isWalking && (
        <button type="button" onClick={leave}>
          <Glyph name="model" /> Back above
        </button>
      )}
      {isSunny && (
        <div>
          <output>{formatClock(sun.minutes)}</output>
          <TimeSlider prototype={prototype} />
        </div>
      )}
      <button
        type="button"
        aria-pressed={isSunny}
        aria-label="Sunlight"
        title="Sunlight"
        onClick={() => setSunny(!isSunny)}
      >
        <Glyph name="sun" />
      </button>
      <button
        type="button"
        aria-pressed={isFurnished}
        aria-label="Furniture"
        title="Furniture"
        onClick={() => setFurnished(!isFurnished)}
      >
        <Glyph name="sofa" />
      </button>
      <button type="button" aria-label="Take a photo" title="Take a photo" onClick={() => booth.current?.takePhoto()}>
        <Glyph name="camera" />
      </button>
    </div>
  );
}
