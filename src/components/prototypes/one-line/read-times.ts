const CLOCK = /(?<hour>\d{1,2})(?::(?<minute>\d{2}))?\s*(?<half>am|pm)?\s*$/iu;
const ABOUT_ROOMS = /bed|room|go|paint/iu;
const HALF_DAY = 12;
const FIRST_MORNING_HOUR = 8;

export function readTimes(query: string): number[] {
  const clock = CLOCK.exec(query)?.groups;
  const hour = Number(clock?.["hour"]);
  const minute = Number(clock?.["minute"] ?? 0);
  if (!clock || hour > 23 || minute > 59 || ABOUT_ROOMS.test(query)) {
    return [];
  }
  return hoursMeant(hour, clock["half"]?.toLowerCase()).map((meant) => meant * 60 + minute);
}

function hoursMeant(hour: number, half: string | undefined): number[] {
  if (hour > HALF_DAY || hour === 0) {
    return [hour];
  }
  const morning = hour % HALF_DAY;
  const evening = morning + HALF_DAY;
  if (half !== undefined) {
    return [half === "am" ? morning : evening];
  }
  return hour < FIRST_MORNING_HOUR || hour === HALF_DAY ? [evening, morning] : [morning, evening];
}
