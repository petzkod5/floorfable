import type { ReactNode } from "react";

import type { UsageReply } from "../../../lib/usage.ts";
import { describeDate } from "../dates.ts";
import { Costs } from "./Costs.tsx";
import { NewPeople } from "./NewPeople.tsx";
import { Readings } from "./Readings.tsx";
import { StoredPictures } from "./StoredPictures.tsx";
import { Uses } from "./Uses.tsx";

import "./usage.css";

export function UsageNumbers({ reply, isCurrent }: { reply: UsageReply; isCurrent: boolean }): ReactNode {
  const { costs, spans, recordedSince, completeSince, uses, newcomers, readings, storedBytes } = reply;
  return (
    <div className="usage-numbers" aria-busy={!isCurrent}>
      <HowFarBack recordedSince={recordedSince} completeSince={completeSince} />
      <Costs costs={costs} spans={spans} countedSince={completeSince ?? recordedSince} />
      <Uses uses={uses} spans={spans} completeSince={completeSince} />
      <NewPeople newcomers={newcomers} />
      <Readings readings={readings} />
      <StoredPictures storedBytes={storedBytes} />
    </div>
  );
}

function HowFarBack({ recordedSince, completeSince }: Pick<UsageReply, "recordedSince" | "completeSince">): ReactNode {
  if (recordedSince === null && completeSince === null) {
    return null;
  }
  return (
    <p className="usage-since">
      {recordedSince !== null && `What people do has only been recorded since ${describeDate(recordedSince)}. `}
      {completeSince === null
        ? "Everything but the costs starts there."
        : `New people, readings and the average home only count from ${describeDate(completeSince)}, because only daily counts are left of the days before.`}
    </p>
  );
}
