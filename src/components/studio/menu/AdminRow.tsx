import type { ReactNode } from "react";

import { mayOpenPanel } from "../../../lib/access-rules.ts";
import type { Role } from "../../../lib/access-rules.ts";
import { ChevronIcon, SettingsIcon } from "../../Icons.tsx";

export function AdminRow({ role }: { role: Role }): ReactNode {
  return (
    mayOpenPanel(role) && (
      <a className="menu-row" href="/admin" target="_blank" rel="noreferrer">
        <SettingsIcon />
        <span>
          Admin
          <small>Who can use Floorfable</small>
        </span>
        <ChevronIcon />
      </a>
    )
  );
}
