import { useState } from "react";
import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import type { AuditGroup } from "../../lib/audit.ts";
import { AuditEntries } from "./AuditEntries.tsx";

import "./audit-log.css";

const FILTERS: [AuditGroup | null, string][] = [
  [null, "Everything"],
  ["access", "Access"],
  ["invites", "Invites"],
  ["people", "People"],
];

export function AuditLog({ settings }: { settings: AccessSettings }): ReactNode {
  const [group, setGroup] = useState<AuditGroup | null>(null);
  return (
    <main className="desk-main">
      <header className="desk-head">
        <h1>Audit log</h1>
      </header>
      <div className="desk-filters" role="group" aria-label="Show">
        {FILTERS.map(([filter, label]) => (
          <button key={label} type="button" aria-pressed={filter === group} onClick={() => setGroup(filter)}>
            {label}
          </button>
        ))}
      </div>
      <AuditEntries key={[group, ...Object.values(settings)].join(" ")} group={group} />
    </main>
  );
}
