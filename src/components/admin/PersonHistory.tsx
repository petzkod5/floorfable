import { useCallback, useRef } from "react";
import type { ReactNode } from "react";

import { describeEntry } from "../../lib/audit.ts";
import { useFocusHeir } from "../use-focus-heir.ts";
import { loadHistory } from "./admin-api.ts";
import { Moment } from "./Moment.tsx";
import { openSection } from "./section-address.ts";
import { TryAgain } from "./TryAgain.tsx";
import { useLoaded } from "./use-loaded.ts";

export function PersonHistory({ id }: { id: string }): ReactNode {
  const load = useCallback(async () => loadHistory(id), [id]);
  const { loaded, loadProblem, reload } = useLoaded(load);
  return (
    <section className="person-history">
      <h3>History</h3>
      {loadProblem !== null && <TryAgain problem={loadProblem} heir=".desk-details" onTry={reload} />}
      {loaded?.data.entries.length === 0 && <p>Nothing yet.</p>}
      <ul>
        {loaded?.data.entries.map((entry) => (
          <li key={entry.id}>
            {entry.admin} {describeEntry(entry)}
            <Moment at={entry.at} />
          </li>
        ))}
      </ul>
      {loaded?.data.hasOlder === true && <OlderEntries shown={loaded.data.entries.length} />}
    </section>
  );
}

function OlderEntries({ shown }: { shown: number }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, ".desk-rail [aria-current]");
  return (
    <p className="person-history-older">
      These are the newest {shown}. Older ones are in the audit log.{" "}
      <button ref={button} type="button" className="link" onClick={() => openSection("log")}>
        Open audit log
      </button>
    </p>
  );
}
