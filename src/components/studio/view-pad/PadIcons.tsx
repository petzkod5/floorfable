import type { ReactNode } from "react";

import { Icon } from "../../Icons.tsx";

export function TiltUpIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 14.5v-10M8 8.5l4-4 4 4M4 17.5c4.5 2.7 11.5 2.7 16 0" />
    </Icon>
  );
}

export function TiltDownIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 9.5v10M8 15.5l4 4 4-4M4 6.5c4.5-2.7 11.5-2.7 16 0" />
    </Icon>
  );
}

export function MinusIcon(): ReactNode {
  return (
    <Icon>
      <path d="M5 12h14" />
    </Icon>
  );
}
