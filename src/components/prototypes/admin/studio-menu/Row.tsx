import type { ReactNode } from "react";

import { ChevronIcon } from "../../../Icons.tsx";

type RowProps = { icon: ReactNode; label: string; detail: string; onOpen: () => void };

export function Row({ icon, label, detail, onOpen }: RowProps): ReactNode {
  return (
    <button type="button" className="menu-row" onClick={onOpen}>
      {icon}
      <span>
        {label}
        <small>{detail}</small>
      </span>
      <ChevronIcon />
    </button>
  );
}
