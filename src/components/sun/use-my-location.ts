import { useEffect, useEffectEvent, useState } from "react";

import type { Place } from "../../lib/sun.ts";
import { findMyLocation } from "./my-location.ts";

type Search = "idle" | "looking" | "failed";
type MyLocation = { search: Search; look: () => void; stop: () => void };

export function useMyLocation(place: Place | null, onFound: (place: Place) => void): MyLocation {
  const [search, setSearch] = useState<Search>("idle");
  const [lastPlace, setLastPlace] = useState(place);
  const isLooking = search === "looking";
  const tellFound = useEffectEvent(onFound);

  if (place !== lastPlace) {
    setLastPlace(place);
    setSearch("idle");
  }

  useEffect(() => {
    if (!isLooking) {
      return;
    }
    const controller = new AbortController();
    findMyLocation({
      signal: controller.signal,
      onFound: (found) => tellFound(found),
      onFailure: () => setSearch("failed"),
    });
    return () => controller.abort();
  }, [isLooking]);

  return { search, look: () => setSearch("looking"), stop: () => setSearch("idle") };
}
