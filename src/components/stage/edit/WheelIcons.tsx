import type { ReactNode } from "react";

import { Icon } from "../../Icons.tsx";

export function MoveIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 3.5v17M3.5 12h17M9.25 6.25 12 3.5l2.75 2.75M9.25 17.75 12 20.5l2.75-2.75M6.25 9.25 3.5 12l2.75 2.75M17.75 9.25 20.5 12l-2.75 2.75" />
    </Icon>
  );
}

export function BacksplashIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 4.5h17v11h-17zM3.5 10h17M9 4.5V10M15 4.5V10M12 10v5.5M2.5 19.5h19" />
    </Icon>
  );
}

export function PutAwayIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 3.5v10M8 9.75l4 4 4-4M4.5 13.5v6h15v-6" />
    </Icon>
  );
}
