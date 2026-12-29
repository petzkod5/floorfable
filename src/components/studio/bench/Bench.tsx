import type { ReactNode } from "react";

import type { StudioParts } from "../studio-parts.ts";
import { changeBench, useBench } from "./bench-place.ts";
import { BenchHead } from "./BenchHead.tsx";
import { FindField } from "./FindField.tsx";
import { FloorSummary } from "./FloorSummary.tsx";
import { FoundList } from "./FoundList.tsx";
import { ToolGroups } from "./ToolGroups.tsx";
import { useBenchPlace } from "./use-bench-place.ts";
import { useFinding } from "./use-finding.ts";

type BenchProps = { studio: StudioParts; onPieceBox: (box: HTMLElement | null) => void };

export function Bench({ studio, onPieceBox }: BenchProps): ReactNode {
  const { homes, panel, toolbox } = studio;
  const bench = useBench();
  const finding = useFinding(studio);
  useBenchPlace(bench);
  const { query } = finding;
  const isIdle = homes.mode === "plan" && panel.name === null;

  function hide(): void {
    panel.close();
    changeBench({ isHidden: true });
  }

  if (bench.isHidden) {
    return null;
  }
  return (
    <>
      <aside className={bench.hasNames ? "bench" : "bench plain"} aria-label="Tools">
        <BenchHead hasNames={bench.hasNames} onHide={hide} />
        <FindField finding={finding} />
        <ToolGroups toolbox={toolbox} query={query} />
      </aside>
      {query !== "" && (
        <section className="panel bench-options finding" aria-label="Found">
          <FoundList finding={finding} />
        </section>
      )}
      {query === "" && isIdle && (
        <section className="panel bench-options" aria-label="This floor">
          <div ref={onPieceBox} className="chosen-piece" />
          <FloorSummary studio={studio} />
        </section>
      )}
    </>
  );
}
