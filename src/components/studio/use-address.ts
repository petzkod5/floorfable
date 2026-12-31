import { useEffect, useEffectEvent, useRef } from "react";

import { addressOfFable, fableInAddress, LIBRARY } from "../../lib/studio-address.ts";
import type { Place, Places } from "./use-places.ts";

type AddressOptions = { places: Places; fableId: string | null; onOpen: (id: string) => Promise<boolean> };

export function useAddress({ places, fableId, onOpen }: AddressOptions): void {
  const { place } = places;
  const shown = useRef<Place>(place);
  const address = place === "library" ? LIBRARY : addressOfFable(fableId);

  useEffect(() => {
    if (address !== `${location.pathname}${location.search}`) {
      const isMove = shown.current !== place;
      history[isMove ? "pushState" : "replaceState"](null, "", address);
    }
    shown.current = place;
  }, [place, address]);

  const goBack = useEffectEvent(async (): Promise<void> => {
    const wanted = new URLSearchParams(location.search).get("fable");
    if (wanted === null) {
      places.leave();
      return;
    }
    const id = fableInAddress(wanted);
    if (id === null || id === fableId) {
      places.enter();
    } else if (!(await onOpen(id))) {
      history.replaceState(null, "", address);
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    const hear = (): void => {
      void goBack();
    };
    globalThis.addEventListener("popstate", hear, { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
}
