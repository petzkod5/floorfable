import type { ReactNode } from "react";

import { formatArea } from "../../../lib/plan/units.ts";
import { chooseQuality, useQuality } from "../../quality/use-quality.ts";
import { describeDay, formatClock } from "../../sun/day-format.ts";
import { Glyph } from "../shared/Glyph.tsx";
import type { Prototype } from "../shared/use-prototype.ts";
import { DayTrack } from "./DayTrack.tsx";
import type { PanelName } from "./Dock.tsx";
import { SunFields } from "./SunFields.tsx";
import { useDay } from "./use-day.ts";

import styles from "./panel.module.css";

export function DockPanel({ name, prototype }: { name: PanelName; prototype: Prototype }): ReactNode {
  return (
    <section className={styles["panel"]} data-name={name}>
      {name === "light" && <LightPanel prototype={prototype} />}
      {name === "rooms" && <RoomsPanel prototype={prototype} />}
      {name === "tune" && <TunePanel prototype={prototype} />}
    </section>
  );
}

function LightPanel({ prototype }: { prototype: Prototype }): ReactNode {
  const { sun, isSunny, setSunny, changeSun } = prototype;
  const { times, isPlaying, togglePlay, stop } = useDay(prototype);
  return (
    <>
      <div className={styles["row"]}>
        <Choice
          options={["Studio", "Sun"]}
          shown={isSunny ? "Sun" : "Studio"}
          onPick={(next) => setSunny(next === "Sun")}
        />
        {isSunny && (
          <>
            <strong className={styles["clock"]}>{formatClock(sun.minutes)}</strong>
            <button
              type="button"
              className={styles["play"]}
              aria-label={isPlaying ? "Stop" : "Play the day"}
              onClick={togglePlay}
            >
              <Glyph name={isPlaying ? "pause" : "play"} size={15} />
            </button>
          </>
        )}
      </div>
      {isSunny ? (
        <>
          <DayTrack sun={sun} onChange={changeSun} onGrab={stop} />
          <p className={styles["note"]}>{describeDay(times, true)}</p>
          <div className={styles["fields"]}>
            <SunFields sun={sun} onChange={changeSun} />
          </div>
        </>
      ) : (
        <p className={styles["note"]}>Even light, for judging the space. Switch to Sun to see a real day.</p>
      )}
    </>
  );
}

function RoomsPanel({ prototype }: { prototype: Prototype }): ReactNode {
  const { plan, units, walkInto } = prototype;
  return (
    <ul className={styles["rooms"]}>
      {plan.rooms.map((room) => (
        <li key={room.name}>
          <button type="button" onClick={() => walkInto(room)}>
            {room.name}
            <span>{formatArea(room.area, units)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function TunePanel({ prototype: { units, setUnits } }: { prototype: Prototype }): ReactNode {
  const quality = useQuality();
  return (
    <>
      <div className={styles["row"]}>
        Units
        <Choice
          options={["Feet", "Meters"]}
          shown={units === "ft" ? "Feet" : "Meters"}
          onPick={(next) => setUnits(next === "Feet" ? "ft" : "m")}
        />
      </div>
      <div className={styles["row"]}>
        Quality
        <Choice
          options={["High", "Low"]}
          shown={quality === "high" ? "High" : "Low"}
          onPick={(next) => chooseQuality(next === "High" ? "high" : "low")}
        />
      </div>
    </>
  );
}

type ChoiceProps = { options: string[]; shown: string; onPick: (option: string) => void };

function Choice({ options, shown, onPick }: ChoiceProps): ReactNode {
  return (
    <div className={styles["choice"]} role="group">
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={option === shown} onClick={() => onPick(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}
