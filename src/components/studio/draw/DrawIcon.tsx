import type { ReactNode } from "react";

import { Icon } from "../../Icons.tsx";

export function DrawIcon(): ReactNode {
  return (
    <Icon>
      <path d="M20 10V4H4v16h7M4 12h7M11 4v4" />
      <path d="m14 20 .6-2.8 5-5 2.2 2.2-5 5Z" />
    </Icon>
  );
}
