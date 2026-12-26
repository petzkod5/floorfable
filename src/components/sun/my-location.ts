import type { Place } from "../../lib/sun.ts";

export const MY_LOCATION = "My location";
const LOCATION_TIMEOUT_MS = 15_000;

type LocationAnswer = { signal: AbortSignal; onFound: (place: Place) => void; onFailure: () => void };

export function findMyLocation({ signal, onFound, onFailure }: LocationAnswer): void {
  const unlessGivenUp =
    <Answer>(use: (answer: Answer) => void) =>
    (answer: Answer): void => {
      if (!signal.aborted) {
        use(answer);
      }
    };
  if (!("geolocation" in navigator)) {
    onFailure();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    unlessGivenUp(({ coords }) =>
      onFound({
        name: MY_LOCATION,
        latitude: hideExactHome(coords.latitude),
        longitude: hideExactHome(coords.longitude),
        zone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    ),
    unlessGivenUp(onFailure),
    { timeout: LOCATION_TIMEOUT_MS },
  );
}

function hideExactHome(degrees: number): number {
  return Math.round(degrees * 10) / 10;
}
