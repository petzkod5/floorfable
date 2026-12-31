import type { ReactNode } from "react";

export type Brush = { isGlass: boolean; reach: number };

type GlassToolsProps = { letter: string; brush: Brush | null; onBrush: (brush: Brush | null) => void };

const TOOLS: { label: string; brush: Brush | null }[] = [
  { label: "Look around", brush: null },
  { label: "Mark glass", brush: { isGlass: true, reach: 0.12 } },
  { label: "Mark finely", brush: { isGlass: true, reach: 0.03 } },
  { label: "Unmark", brush: { isGlass: false, reach: 0.03 } },
];

export function GlassTools({ letter, brush, onBrush }: GlassToolsProps): ReactNode {
  return (
    <div className="desk-filters" role="group" aria-label={`What dragging does on ${letter}`}>
      {TOOLS.map((tool) => (
        <button key={tool.label} type="button" aria-pressed={brush === tool.brush} onClick={() => onBrush(tool.brush)}>
          {tool.label}
        </button>
      ))}
    </div>
  );
}
