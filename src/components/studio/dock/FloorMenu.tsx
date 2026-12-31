import type { ReactNode } from "react";

import { ChevronIcon, FloorsIcon } from "../../Icons.tsx";
import { PopupButton } from "../../PopupButton.tsx";
import type { FloorTools } from "./floor-tools.ts";

export function FloorMenu({ floors: { stops } }: { floors: FloorTools }): ReactNode {
  const shown = stops.find(({ isShown }) => isShown)?.name ?? "Floor";
  return (
    <div className="dock-group">
      <PopupButton
        look="tool with-words"
        label={`Floor: ${shown}`}
        place="above"
        renderFace={() => (
          <>
            <FloorsIcon />
            <span className="tool-words">{shown}</span>
            <ChevronIcon />
          </>
        )}
        renderContent={(close) =>
          stops.map(({ id, name, isShown, show }) => (
            <button
              key={id}
              type="button"
              className="popup-row"
              aria-current={isShown}
              onClick={() => {
                show();
                close();
              }}
            >
              {name}
            </button>
          ))
        }
      />
      <span className="sr-only" role="status">
        {shown}
      </span>
    </div>
  );
}
