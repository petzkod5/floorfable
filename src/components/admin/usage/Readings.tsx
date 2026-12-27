import type { ReactNode } from "react";

import type { EndedReadings, ReadingQuality } from "../../../lib/usage.ts";
import { describeNumber } from "../describe-number.ts";
import {
  describeSavedAnswers,
  describeSecondLooks,
  describeSeconds,
  KIND_NAMES,
  PROBLEM_NAMES,
} from "./describe-readings.ts";
import { ShareTable } from "./ShareTable.tsx";
import { UsageSection } from "./UsageSection.tsx";

export function Readings({ readings }: { readings: ReadingQuality }): ReactNode {
  const { ended, problems } = readings;
  return (
    <UsageSection title="How well readings work">
      {ended.length === 0 ? (
        <p>No end of a reading was recorded in this period.</p>
      ) : (
        <KnownReadings ended={ended} problems={problems} />
      )}
    </UsageSection>
  );
}

function KnownReadings({ ended, problems }: ReadingQuality): ReactNode {
  const floors = ended.find(({ kind }) => kind === "floor");
  return (
    <>
      <EndedTable ended={ended} />
      <p className="usage-note">
        If a floor was tried again, only its last try counts. The times are from the start of that try to its end, also
        if it failed, but not if it was cancelled, was interrupted or ended before its answer came. Floors with a saved
        answer count too, and those arrive at once.
      </p>
      {floors && (
        <p>
          {describeSecondLooks(floors)} {describeSavedAnswers(floors)}
        </p>
      )}
      {problems.length > 0 && (
        <ShareTable
          heads={["Why they failed", "How often"]}
          rows={problems.map(({ problem, times }) => ({ name: PROBLEM_NAMES[problem], amount: times }))}
          whole={problems.reduce((sum, { times }) => sum + times, 0)}
        />
      )}
    </>
  );
}

function EndedTable({ ended }: { ended: EndedReadings[] }): ReactNode {
  return (
    <table className="desk-table usage-table usage-ended">
      <thead>
        <tr>
          <th scope="col">What</th>
          <th scope="col">Worked</th>
          <th scope="col">Failed</th>
          <th scope="col">Cancelled</th>
          <th scope="col">Half took up to</th>
          <th scope="col">9 of 10 took up to</th>
        </tr>
      </thead>
      <tbody>
        {ended.map(({ kind, done, failed, cancelled, halfWithin, mostWithin }) => (
          <tr key={kind}>
            <th scope="row">{KIND_NAMES[kind]}</th>
            <td data-head="Worked">{describeNumber(done)}</td>
            <td data-head="Failed">{describeNumber(failed)}</td>
            <td data-head="Cancelled">{describeNumber(cancelled)}</td>
            <td data-head="Half took up to">{describeSeconds(halfWithin)}</td>
            <td data-head="9 of 10 took up to">{describeSeconds(mostWithin)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
