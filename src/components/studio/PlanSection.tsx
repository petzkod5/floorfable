import type { ReactNode } from "react";

import type { HomeFloor } from "./home.ts";
import { PlanOverlay } from "./PlanOverlay.tsx";

type PlanSectionProps = {
  floor: HomeFloor;
  busy: boolean;
  onReadAgain: (picture: Blob) => void;
};

export function PlanSection({ floor, busy, onReadAgain }: PlanSectionProps): ReactNode {
  const { uploadedPicture } = floor;
  return (
    <section>
      <h2>{floor.name}</h2>
      <PlanOverlay title={floor.name} src={floor.src} width={floor.width} height={floor.height} raw={floor.raw} />
      <p className="key">
        <span className="wall">Wall</span> <span className="door">Door or passage</span>{" "}
        <span className="window">Window</span> <span className="stair">Stairs</span>
      </p>
      {uploadedPicture && !busy && (
        <p className="again">
          Something wrong?{" "}
          <button type="button" onClick={() => onReadAgain(uploadedPicture)}>
            Read this plan again
          </button>{" "}
          with a more careful model.
        </p>
      )}
    </section>
  );
}
