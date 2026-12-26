import type { ReactNode } from "react";

import { DoorMark, StairMark, WallMark, WindowMark } from "./FoundParts.tsx";

const LINE = [
  { x: 8, y: 10 },
  { x: 36, y: 10 },
];
const STROKE = 3;

const MARKS = [
  { words: "Wall", Mark: WallMark },
  { words: "Door or passage", Mark: DoorMark },
  { words: "Window", Mark: WindowMark },
  { words: "Stairs", Mark: StairMark },
];

export function PlanKey(): ReactNode {
  return (
    <ul className="plan-key">
      {MARKS.map(({ words, Mark }) => (
        <li key={words}>
          <svg className="found" viewBox="0 0 44 20" aria-hidden="true">
            <Mark path={LINE} stroke={STROKE} />
          </svg>
          {words}
        </li>
      ))}
    </ul>
  );
}
