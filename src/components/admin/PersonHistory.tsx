import { useCallback } from "react";
import type { ReactNode } from "react";

import { describeEntry } from "../../lib/audit.ts";
import { loadHistory } from "./admin-api.ts";
import { Moment } from "./Moment.tsx";
import { TryAgain } from "./TryAgain.tsx";
import { useLoaded } from "./use-loaded.ts";

export function PersonHistory({ id }: { id: string }): ReactNode {
  const load = useCallback(async () => loadHistory(id), [id]);
  const { loaded, loadProblem, reload } = useLoaded(load);
  return (
    <section className="person-history">
      <h3>History</h3>
      {loadProblem !== null && <TryAgain problem={loadProblem} heir=".desk-details" onTry={reload} />}
      {loaded?.data.length === 0 && <p>Nothing yet.</p>}
      <ul>
        {loaded?.data.map((entry) => (
          <li key={entry.id}>
            {entry.admin} {describeEntry(entry)}
            <Moment at={entry.at} />
          </li>
        ))}
      </ul>
    </section>
  );
}
