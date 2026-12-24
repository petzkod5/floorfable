import { useId, useMemo } from "react";
import type { ReactNode } from "react";

import { clamp } from "../../../lib/plan/geometry.ts";
import { HORIZON, startOfDay, sunPosition } from "../../../lib/sun.ts";
import type { SunSettings } from "../../../lib/sun.ts";
import { formatClock, LAST_MINUTE } from "../../sun/day-format.ts";
import type { ChangeSun } from "../../sun/use-day-player.ts";

import styles from "./day-track.module.css";

const STEP = 15;
const LOWEST = -22;
const NIGHT_SOFTNESS = 22;
const HIGHEST = 75;
const TOP = 6;
const BOTTOM = 94;

type DayTrackProps = { sun: SunSettings; onChange: ChangeSun; onGrab?: () => void };

export function DayTrack({ sun, onChange, onGrab }: DayTrackProps): ReactNode {
  const id = useId();
  const { place, date, minutes } = sun;
  const altitudeAt = useMemo(() => {
    const start = startOfDay(date, place.zone);
    return (minute: number): number => sunPosition(start + minute * 60_000, place).altitude;
  }, [place, date]);
  const scale = useMemo(() => scaleFor(altitudeAt), [altitudeAt]);
  const path = useMemo(() => drawPath(altitudeAt, scale), [altitudeAt, scale]);
  const altitude = altitudeAt(minutes);
  const horizon = scale(HORIZON);

  return (
    <div className={styles["track"]}>
      <svg viewBox={`0 0 ${LAST_MINUTE} 100`} preserveAspectRatio="none" aria-hidden="true">
        <line
          className={styles["horizon"]}
          x2={LAST_MINUTE}
          y1={horizon}
          y2={horizon}
          vectorEffect="non-scaling-stroke"
        />
        <path className={styles["path"]} d={path} vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className={styles["sun"]}
        data-up={altitude > HORIZON}
        style={{ left: `${(minutes / LAST_MINUTE) * 100}%`, top: `${scale(altitude)}%` }}
      />
      <input
        id={id}
        type="range"
        min={0}
        max={LAST_MINUTE}
        step={5}
        value={minutes}
        aria-label="Time of day"
        aria-valuetext={formatClock(minutes)}
        onChange={(event) => {
          onGrab?.();
          const next = Number(event.target.value);
          onChange((now) => ({ ...now, minutes: next }));
        }}
      />
    </div>
  );
}

type Scale = (altitude: number) => number;

function scaleFor(altitudeAt: (minute: number) => number): Scale {
  const noon = Math.max(...Array.from({ length: 24 }, (_, hour) => altitudeAt(hour * 60)));
  const highest = clamp(noon, 10, HIGHEST);
  return (altitude) => {
    const eased = altitude < 0 ? LOWEST * (1 - Math.exp(altitude / NIGHT_SOFTNESS)) : Math.min(altitude, highest);
    const share = (eased - LOWEST) / (highest - LOWEST);
    return BOTTOM - share * (BOTTOM - TOP);
  };
}

function drawPath(altitudeAt: (minute: number) => number, scale: Scale): string {
  const stops = Array.from({ length: Math.ceil(LAST_MINUTE / STEP) + 1 }, (_, index) =>
    Math.min(index * STEP, LAST_MINUTE),
  );
  return `M${stops.map((minute) => `${minute} ${scale(altitudeAt(minute)).toFixed(2)}`).join("L")}`;
}
