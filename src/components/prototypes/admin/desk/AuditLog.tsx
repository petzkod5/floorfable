import { useState } from "react";
import type { ReactNode } from "react";

import { useAdmin } from "../AdminWorld.tsx";
import { describeTime } from "../words.ts";
import table from "./table.module.css";

const TOPICS = ["Everything", "Access", "Invites", "People"] as const;

export function AuditLog(): ReactNode {
  const { world } = useAdmin();
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("Everything");
  const entries = world.log.filter((entry) => topic === "Everything" || entry.topic === topic);
  return (
    <>
      <header className={table["head"]}>
        <h1>Audit log</h1>
      </header>
      <div className={table["filters"]}>
        {TOPICS.map((name) => (
          <button key={name} type="button" aria-pressed={topic === name} onClick={() => setTopic(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className={table["scroll"]}>
        <table>
          <thead>
            <tr>
              <th>Admin</th>
              <th>What they did</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(({ id, at, by, did }) => (
              <tr key={id}>
                <td>{by}</td>
                <td className={table["wide"]}>{did}</td>
                <td>{describeTime(at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
