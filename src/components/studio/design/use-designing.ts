import { useMemo, useState } from "react";

import type { Design, DesignScope } from "../../../lib/design/design.ts";
import { withDesign } from "../../../lib/design/with-design.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import { changeFurnished } from "../furniture-choice.ts";
import { keepShown } from "../home.ts";
import type { Autosave } from "../saving/autosave.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import type { Work } from "../saving/work.ts";
import type { Homes } from "../use-homes.ts";
import { useLatestJob } from "../use-latest-job.ts";
import type { LatestJob } from "../use-latest-job.ts";
import { leaveForSure } from "./follow-design.ts";
import { makeDesign, WHILE_DESIGNING } from "./make-design.ts";
import { asPreview, previewOf } from "./preview.ts";
import type { Preview } from "./preview.ts";
import { useTaste } from "./use-taste.ts";
import type { TasteControl } from "./use-taste.ts";
import { useWhenLeaving } from "./use-when-leaving.ts";

export type DesigningOptions = {
  ownerId: string;
  homes: Homes;
  autosave: Autosave<Work>;
  panel: OpenPanel;
  onSignedOut: () => void;
};
type Made = { id: string; design: Design; homeId: string };
export type DesigningControl = Pick<LatestJob, "progress" | "problem" | "clearProblem"> & {
  ownerId: string;
  homes: Homes;
  panel: OpenPanel;
  fableId: string | null;
  taste: TasteControl;
  preview: Preview | null;
  reminders: number;
  done: string | null;
  saveFirst: () => void;
  start: (scope: DesignScope) => void;
  cancel: () => void;
  keep: () => void;
  discard: () => void;
};

export function useDesigning(options: DesigningOptions): DesigningControl {
  const { ownerId, homes, autosave, panel, onSignedOut } = options;
  const { home } = homes;
  const job = useLatestJob(onSignedOut);
  const [made, setMade] = useState<Made | null>(null);
  const [reminders, setReminders] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const fableId = useSaveState(autosave, (state) => state.fableId);
  const taste = useTaste({ fableId, isWanted: panel.name === "design", ownerId, onSignedOut });
  const design = made?.homeId === home.id ? made.design : null;
  const seen = useMemo(() => design && withDesign(home, design), [home, design]);

  function letGo(news: string | null): void {
    job.cancel();
    if (made) {
      void leaveForSure(made.id, ownerId);
    }
    setMade(null);
    setReminders(0);
    setDone(news);
  }

  useWhenLeaving(home.id, () => letGo(null));

  async function run(scope: DesignScope, signal: AbortSignal): Promise<void> {
    job.report({ task: "Designing your home", patience: WHILE_DESIGNING, pictures: [], startedAt: performance.now() });
    const result = await makeDesign({ scope, autosave, taste }, { ownerId, ...job.watchFor(signal) });
    changeFurnished(true);
    setMade({ ...result, homeId: home.id });
    setDone("Your design is ready. Keep it or discard it.");
    panel.leave("design");
  }

  return {
    ...job,
    ownerId,
    panel,
    fableId,
    taste,
    preview: seen && design ? previewOf(design, seen.leftOut) : null,
    reminders,
    done,
    homes: seen ? asPreview(homes, keepShown(home, seen.home), () => setReminders((count) => count + 1)) : homes,
    saveFirst: () => autosave.startAgain(),
    start: (scope) => {
      setDone(null);
      void job.run(async (signal) => run(scope, signal));
    },
    cancel: () => letGo("The design was cancelled. Your home hasn't changed."),
    keep: () => {
      if (design) {
        const { pieces, startOver } = design;
        const refusal = homes.edit({ name: "keep-design", input: { pieces, startOver } });
        if (refusal) {
          setDone(refusal.message);
          return;
        }
        taste.noteDesigned(design.taste);
        letGo("The design is in your home now. Undo takes it out again.");
      }
    },
    discard: () => letGo("The design was discarded. Your home is as it was."),
  };
}
