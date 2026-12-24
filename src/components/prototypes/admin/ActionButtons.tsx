import type { ReactNode } from "react";

import type { Action } from "./actions.ts";
import { useAdmin } from "./AdminWorld.tsx";

export function ActionButtons({ actions }: { actions: Action[] }): ReactNode {
  const { run } = useAdmin();
  return actions.map((action) => (
    <button
      key={action.label}
      type="button"
      data-dangerous={action.isDangerous || undefined}
      onClick={() => run(action)}
    >
      {action.label}
    </button>
  ));
}
