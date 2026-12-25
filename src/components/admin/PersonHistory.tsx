import { useCallback } from "react";
import type { ReactNode } from "react";

import { describeEntry } from "../../lib/audit.ts";
import { loadHistory } from "./admin-api.ts";
import { useLoaded } from "./use-loaded.ts";

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function PersonHistory({ id }: { id: string }): ReactNode {
  const load = useCallback(async () => loadHistory(id), [id]);
  const { loaded, loadProblem } = useLoaded(load);
  return (
    <section className="person-history">
      <h3>What admins did</h3>
      {loadProblem !== null && (
        <p className="desk-problem" role="alert">
          {loadProblem}
        </p>
      )}
      {loaded?.data.length === 0 && <p>Nothing yet.</p>}
      <ul>
        {loaded?.data.map((entry) => (
          <li key={entry.id}>
            {entry.admin} {describeEntry(entry)}
            <time dateTime={new Date(entry.at).toISOString()}>{timeFormat.format(entry.at)}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}
