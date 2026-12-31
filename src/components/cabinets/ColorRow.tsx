import type { ReactNode } from "react";

import { PaintMixer } from "../stage/edit/PaintMixer.tsx";

type Swatch = { name: string; color: string };
type ColorRowProps = {
  label: string;
  swatches: Swatch[];
  chosen: string;
  isChosen?: boolean;
  onChoose: (color: string) => void;
};

export function ColorRow({ label, swatches, chosen, isChosen = true, onChoose }: ColorRowProps): ReactNode {
  return (
    <>
      <div className="paint-colors cabinet-colors" role="group" aria-label={label}>
        {swatches.map(({ name, color }) => (
          <button
            key={color}
            type="button"
            className="paint-color"
            style={{ backgroundColor: color }}
            title={name}
            aria-label={name}
            aria-pressed={isChosen && chosen.toLowerCase() === color}
            onClick={() => onChoose(color)}
          />
        ))}
      </div>
      <PaintMixer color={chosen} onMix={onChoose} />
    </>
  );
}
