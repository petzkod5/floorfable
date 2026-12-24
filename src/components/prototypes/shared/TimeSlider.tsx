import { useMemo } from "react";
import type { ReactNode } from "react";

import { daylight } from "../../../lib/daylight.ts";
import { startOfDay, sunPosition } from "../../../lib/sun.ts";
import { formatClock, LAST_MINUTE } from "../../sun/day-format.ts";
import type { Prototype } from "./use-prototype.ts";
import { withVariable } from "./with-variable.ts";

import styles from "./time-slider.module.css";

const STOPS = 24;

export function TimeSlider({ prototype }: { prototype: Prototype }): ReactNode {
  const { sun, isSunny, changeSun, setSunny } = prototype;
  const { date, place, minutes } = sun;
  const sky = useMemo(() => {
    const start = startOfDay(date, place.zone);
    const colors = Array.from({ length: STOPS + 1 }, (_, stop) => {
      const time = start + (stop / STOPS) * LAST_MINUTE * 60_000;
      return daylight(sunPosition(time, place).altitude).view;
    });
    return `linear-gradient(90deg, ${colors.join(", ")})`;
  }, [date, place]);
  return (
    <input
      type="range"
      className={styles["slider"]}
      data-off={!isSunny}
      min={0}
      max={LAST_MINUTE}
      step={5}
      value={minutes}
      aria-label="Time of day"
      aria-valuetext={formatClock(minutes)}
      style={withVariable("--sky", sky)}
      onChange={(event) => {
        const next = Number(event.target.value);
        setSunny(true);
        changeSun((now) => ({ ...now, minutes: next }));
      }}
    />
  );
}
