import type { ReactNode } from "react";

const PATHS = {
  plan: "M3.5 3.5h13v13h-13zM3.5 9.5h6M9.5 9.5v-6M12.5 16.5v-5h4",
  model: "M10 2.8 16.5 6.4v7.2L10 17.2 3.5 13.6V6.4zM3.5 6.4 10 10l6.5-3.6M10 10v7.2",
  walk: "M10 5.2a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2M10 7.2v5M10 12.2 7.4 18M10 12.2l2.8 5.8M6.6 10.4 10 7.4l3.4 3",
  sun: "M10 13.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8M10 1.8v1.8M10 16.4v1.8M1.8 10h1.8M16.4 10h1.8M4.2 4.2l1.3 1.3M14.5 14.5l1.3 1.3M4.2 15.8l1.3-1.3M14.5 5.5l1.3-1.3",
  sofa: "M4.5 9V6.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2V9M3 9.4a1.5 1.5 0 0 1 3 0v2.1h8V9.4a1.5 1.5 0 0 1 3 0v5.1H3zM5 14.5v1.6M15 14.5v1.6",
  rooms: "M6.5 5h10M6.5 10h10M6.5 15h10M3.5 5h.01M3.5 10h.01M3.5 15h.01",
  camera: "M2.8 6.4h3.4l1.4-2.2h4.8l1.4 2.2h3.4v9.4H2.8zM10 13.6a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4",
  tune: "M3 6h8M15 6h2M3 14h2M9 14h8M13 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4M7 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  down: "m6 8 4 4 4-4",
  back: "M11.5 5 6.5 10l5 5",
  play: "M6.5 4.2v11.6L16 10z",
  pause: "M7 4.5v11M13 4.5v11",
  upload: "M10 13V3.6M6.4 7 10 3.4 13.6 7M3.5 13v3.5h13V13",
  homes: "M3.5 4.5h5v5h-5zM11.5 4.5h5v5h-5zM3.5 12h5v4.5h-5zM11.5 12h5v4.5h-5z",
  ruler: "M2.8 13.2 13.2 2.8l4 4L6.8 17.2zM6 10l1.6 1.6M8.6 7.4l2.2 2.2M11.2 4.8l1.6 1.6",
  person: "M10 9.6a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4.2 16.8a5.8 5.8 0 0 1 11.6 0",
  roller: "M3.5 3.5h10.8v4.4H3.5zM14.3 5.6h2.4v4.2H10v2.4M8.8 12.2h2.4v5H8.8z",
  undo: "M7.5 4.5 3.5 8.5l4 4M3.5 8.5h8a4.2 4.2 0 0 1 0 8.4H9",
  turn: "M16.2 10a6.2 6.2 0 1 1-2-4.6M14.6 2.4v3.4h-3.4",
  bin: "M4 5.8h12M8 5.8V3.6h4v2.2M5.4 5.8l.8 10.8h7.6l.8-10.8",
  swap: "M12 3.5h4.5V8M16.5 3.5 11 9M8 16.5H3.5V12M3.5 16.5 9 11",
  search: "M9 14.6A5.6 5.6 0 1 0 9 3.4a5.6 5.6 0 0 0 0 11.2M13.2 13.2l3.6 3.6",
  next: "m8 5 5 5-5 5",
} as const;

export type GlyphName = keyof typeof PATHS;

export function Glyph({ name, size = 18 }: { name: GlyphName; size?: number }): ReactNode {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Mark({ size = 20 }: { size?: number }): ReactNode {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M6 17.5H2.5v-15h15v15H11M11 2.5v7h6.5" strokeWidth="2" />
      <path d="M6 17.5v-5a5 5 0 0 1 5 5" strokeWidth="1.2" />
    </svg>
  );
}
