import { useMemo } from "react";

import { sunTimes } from "../../../lib/sun.ts";
import type { SunTimes } from "../../../lib/sun.ts";
import { playableSpan } from "../../sun/day-format.ts";
import { useDayPlayer } from "../../sun/use-day-player.ts";
import type { Prototype } from "../shared/use-prototype.ts";

type Day = { times: SunTimes; isPlaying: boolean; togglePlay: () => void; stop: () => void };

export function useDay({ sun, changeSun }: Prototype): Day {
  const { place, date, minutes } = sun;
  const times = useMemo(() => sunTimes(date, place), [date, place]);
  const { playing, play, stop } = useDayPlayer(minutes, playableSpan(times), changeSun);
  return { times, isPlaying: playing, togglePlay: playing ? stop : play, stop };
}
