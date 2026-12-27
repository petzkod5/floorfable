import { once } from "node:events";

import { MAX_PAGES } from "../../lib/floors.ts";
import { MAX_PREPARED_BYTES } from "../image.ts";

type Loaded = { data: Uint8Array };
type Held = { bytes: number };
export type Place = {
  load: <Picture extends Loaded>(open: () => Promise<Picture>, cancelled: AbortSignal) => Promise<Picture>;
  leave: () => void;
};
export type Room = { isOpen: () => boolean; mostPages: () => number; enter: (pages: number) => Place };

const MOST_HELD_BYTES = 60_000_000;

export function createRoom(): Room {
  const places = new Set<Held>();
  const changes = new EventTarget();
  let gathering: Held | null = null;
  let isGathererWaiting = false;

  function isFull(): boolean {
    return [...places].reduce((sum, { bytes }) => sum + bytes, MAX_PREPARED_BYTES) > MOST_HELD_BYTES;
  }

  async function waitForMore(place: Held, cancelled: AbortSignal): Promise<void> {
    if (isFull() && places.size > 1) {
      isGathererWaiting = true;
      await once(changes, "left", { signal: cancelled });
      await waitForMore(place, cancelled);
      return;
    }
    isGathererWaiting = false;
    place.bytes += MAX_PREPARED_BYTES;
  }

  function enter(pages: number): Place {
    const place = { bytes: MAX_PREPARED_BYTES };
    let missing = Math.max(1, pages);
    const stopGathering = (): void => {
      if (gathering === place) {
        gathering = null;
        isGathererWaiting = false;
      }
    };
    places.add(place);
    gathering = missing > 1 ? place : gathering;
    return {
      load: async (open, cancelled) => {
        await (missing < pages ? waitForMore(place, cancelled) : null);
        const picture = await open();
        place.bytes += picture.data.byteLength - MAX_PREPARED_BYTES;
        missing -= 1;
        if (missing === 0) {
          stopGathering();
        }
        return picture;
      },
      leave: () => {
        places.delete(place);
        stopGathering();
        changes.dispatchEvent(new Event("left"));
      },
    };
  }

  return {
    isOpen: () => !isGathererWaiting && !isFull(),
    mostPages: () => (gathering === null ? MAX_PAGES : 1),
    enter,
  };
}
