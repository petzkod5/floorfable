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
  const { costs, weeks, recordedSince, uses, newcomers, readings, storedBytes } = reply;
  return (
    <div className="usage-numbers" aria-busy={!isCurrent}>
      {recordedSince !== null && (
        <p className="usage-since">
          What people do has only been recorded since {describeDate(recordedSince)}. Everything but the costs starts
          there.
        </p>
      )}
      <Costs costs={costs} weeks={weeks} recordedSince={recordedSince} />
      <Uses uses={uses} weeks={weeks} />
      <NewPeople newcomers={newcomers} />
      <Readings readings={readings} />
      <StoredPictures storedBytes={storedBytes} />
    </div>
  );
}
