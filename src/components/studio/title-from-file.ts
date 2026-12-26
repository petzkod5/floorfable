import { MAX_TITLE } from "../../lib/fable.ts";

const NAMELESS = "New home";
const MADE_UP = /^(?:p\d{7}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/iu;
const DEVICE_WORDS = new Set(
  [
    "img image images dsc dscn dscf dcim pxl mvimg pano gopr photo picture pic screenshot screen",
    "scan scans scanned scanner camscanner scn skm skmbt epson brn doc document untitled unnamed whatsapp",
  ].flatMap((words) => words.split(" ")),
);
const WORDS_BESIDE = new Set(
  [
    "adobe genius office microsoft lens shot new file from to at am pm wa mp c e edited copy",
    "jan feb mar apr may jun jul aug sep sept oct nov dec",
    "january february march april june july august september october november december",
  ].flatMap((words) => words.split(" ")),
);

export function titleFromFile(fileName: string): string {
  const name = fileName
    .normalize()
    .replace(/\.[^.]+$/u, "")
    .trim();
  if (isFromDevice(name)) {
    return NAMELESS;
  }
  const separators = /\s/u.test(name) ? /[\s_]+/gu : /[_-]+/gu;
  const words = name.replaceAll(separators, " ").trim();
  return `${words.charAt(0).toLocaleUpperCase()}${words.slice(1)}`.slice(0, MAX_TITLE).trim() || NAMELESS;
}

function isFromDevice(name: string): boolean {
  const words = name.toLowerCase().match(/\p{L}+/gu) ?? [];
  const isNamedByDevice = words.length === 0 || words.some((word) => DEVICE_WORDS.has(word));
  return (
    MADE_UP.test(name) || (isNamedByDevice && words.every((word) => DEVICE_WORDS.has(word) || WORDS_BESIDE.has(word)))
  );
}
