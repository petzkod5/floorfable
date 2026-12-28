import { useEffect, useState } from "react";

import { explainProblem } from "../../explain-problem.ts";
import { UndrawableError } from "../../model-files/undrawable-error.ts";
import { loadDraftFile } from "../admin-api.ts";
import { readDraftModel } from "./draft-model.ts";
import type { DraftModel } from "./draft-model.ts";
import type { ModelDrawer } from "./model-drawer.ts";

type Problem = { text: string; mayPass: boolean };
type LoadingModel = { model: DraftModel | null; problem: Problem | null };

export function useDraftModel(draftId: string, drawer: ModelDrawer): LoadingModel {
  const [model, setModel] = useState<DraftModel | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let loaded: DraftModel | null = null;
    async function load(): Promise<void> {
      try {
        drawer.openRenderer();
        const found = await loadModel(draftId, signal);
        if (signal.aborted) {
          found.dispose();
          return;
        }
        loaded = found;
        setModel(found);
      } catch (error) {
        if (!signal.aborted) {
          setProblem({ text: explainProblem(error), mayPass: !(error instanceof UndrawableError) });
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      loaded?.dispose();
    };
  }, [draftId, drawer]);

  return { model, problem };
}

async function loadModel(draft: string, signal: AbortSignal): Promise<DraftModel> {
  const [shape, texture] = await Promise.all([
    loadDraftFile({ draft, file: "shape" }, signal),
    loadDraftFile({ draft, file: "texture" }, signal),
  ]);
  return readDraftModel({ shape, texture });
}
