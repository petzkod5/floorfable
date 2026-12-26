import type { SavedPhoto } from "./photo-store.ts";

type Place = Pick<SavedPhoto, "home" | "room">;
type Named = Place & Pick<SavedPhoto, "takenAt">;

const WHEN = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "medium" });
const SORTABLE = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "medium" });
const LETTERS = new Intl.Segmenter("en");
const BYTES = new TextEncoder();
const REFUSED_IN_FILES = /[\\/:*?"<>|\p{Cc}\p{Bidi_Control}\s]+/gu;
const DOTS_IN_FRONT = /^[.\s]+/u;
const MOST_BYTES = 100;

export function placeName({ home, room }: Place): string {
  return [home, room].filter(Boolean).join(", ");
}

export function whenTaken({ takenAt }: Pick<Named, "takenAt">): string {
  return WHEN.format(takenAt);
}

export function photoName(photo: Named): string {
  return `${placeName(photo)}, ${whenTaken(photo)}`;
}

export function photoFileName({ home, room, takenAt }: Named): string {
  const place = placeName({ home: forFiles(home) || "Floorfable", room: forFiles(room ?? "") });
  return `${place}, ${SORTABLE.format(takenAt).replaceAll(":", ".")}.png`;
}

function forFiles(text: string): string {
  const allowed = text.toWellFormed().replaceAll(REFUSED_IN_FILES, " ").replace(DOTS_IN_FRONT, "");
  let short = "";
  for (const { segment } of LETTERS.segment(allowed)) {
    if (BYTES.encode(short + segment).length > MOST_BYTES) {
      break;
    }
    short += segment;
  }
  return short.trim();
}
