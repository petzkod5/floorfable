import { useRef } from "react";
import type { ReactNode } from "react";

import { describeEntry } from "../../lib/audit.ts";
import type { AuditGroup } from "../../lib/audit.ts";
import { useFocusHeir } from "../use-focus-heir.ts";
import { useAuditEntries } from "./use-audit-entries.ts";

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function AuditEntries({ group }: { group: AuditGroup | null }): ReactNode {
  const { entries, hasOlder, isLoading, problem, loadMore } = useAuditEntries(group);
  return (
    <>
      {entries.length > 0 && (
        <table className="desk-table audit-table">
          <thead>
            <tr>
              <th scope="col">Admin</th>
              <th scope="col">What they did</th>
              <th scope="col">When</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.admin}</td>
                <td>{describeEntry(entry)}</td>
                <td>
                  <time dateTime={new Date(entry.at).toISOString()}>{timeFormat.format(entry.at)}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {problem !== null && (
        <p className="desk-problem" role="alert">
          The audit log couldn&apos;t be loaded. {problem}
        </p>
      )}
      <footer className="audit-more">
        {(hasOlder || problem !== null) && (
          <MoreButton label={problem === null ? "Show older" : "Try again"} onMore={loadMore} />
        )}
        <p role="status" tabIndex={-1}>
          {describeProgress({ count: entries.length, hasOlder, isLoading, hasFailed: problem !== null })}
        </p>
      </footer>
    </>
  );
}

function MoreButton({ label, onMore }: { label: string; onMore: () => void }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, ".audit-more [role=status]");
  return (
    <button ref={button} type="button" className="desk-action" onClick={onMore}>
      {label}
    </button>
  );
}

type AuditProgress = { count: number; hasOlder: boolean; isLoading: boolean; hasFailed: boolean };

function describeProgress({ count, hasOlder, isLoading, hasFailed }: AuditProgress): string {
  if (isLoading) {
    return "Loading…";
  }
  if (hasFailed) {
    return "";
  }
  if (count === 0) {
    return "Nothing here yet.";
  }
  return hasOlder ? `Showing the newest ${count}.` : "No older entries.";
}
