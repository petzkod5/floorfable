import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { takeFocus } from "../../take-focus.ts";
import { ProgressNote } from "../menu/ProgressNote.tsx";
import { useDesigner } from "./designer-context.ts";
import { DesignPreview } from "./DesignPreview.tsx";
import { Questionnaire } from "./Questionnaire.tsx";
import { StartDesign } from "./StartDesign.tsx";

type View = "unsaved" | "loading" | "failed" | "making" | "preview" | "questions" | "start";

const TITLES: Record<View, string> = {
  unsaved: "Design with AI",
  loading: "Design with AI",
  failed: "Design with AI",
  making: "Design with AI",
  preview: "Your new design",
  questions: "Your taste",
  start: "Design with AI",
};

export function DesignPanel(): ReactNode {
  const { panel, fableId } = useDesigner();
  const [answering, setAnswering] = useState<string | null>(null);
  const view = useView(answering !== null && answering === fableId);
  const heading = useRef<HTMLHeadingElement>(null);
  const before = useRef(view);
  const isOpen = panel.name === "design";

  useEffect(() => {
    if (before.current !== view && isOpen) {
      takeFocus(heading.current);
    }
    before.current = view;
  }, [view, isOpen]);

  return (
    <div className="design-content">
      <h2 ref={heading} tabIndex={-1}>
        {TITLES[view]}
      </h2>
      {view === "questions" && <Questionnaire onDone={() => setAnswering(null)} />}
      {view === "start" && <StartDesign onAnswer={() => setAnswering(fableId)} />}
      {view === "preview" && <DesignPreview />}
      {view === "making" && <Making />}
      {view === "unsaved" && <Unsaved />}
      {view === "failed" && <Failed />}
      {view === "loading" && <p>Getting your answers</p>}
    </div>
  );
}

function useView(isAnswering: boolean): View {
  const { progress, preview, fableId, taste } = useDesigner();
  if (progress) {
    return "making";
  }
  if (preview) {
    return "preview";
  }
  if (fableId === null) {
    return "unsaved";
  }
  if (taste.status === "loading" || taste.status === "failed") {
    return taste.status;
  }
  return isAnswering ? "questions" : "start";
}

function Making(): ReactNode {
  const { progress, cancel } = useDesigner();
  return (
    <>
      {progress && <ProgressNote progress={progress} reminders={0} onCancel={cancel} />}
      <p className="setting-note">You can go on looking around. Nothing changes until you keep the design.</p>
    </>
  );
}

function Unsaved(): ReactNode {
  const { saveFirst } = useDesigner();
  return (
    <>
      <p>
        Tell Claude what you like, and it furnishes this home with pieces that stores have in stock. Your answers are
        kept with your Fable, so save this home first.
      </p>
      <button type="button" className="primary" onClick={saveFirst}>
        Save this home
      </button>
    </>
  );
}

function Failed(): ReactNode {
  const { taste } = useDesigner();
  return (
    <>
      <p role="alert">Your answers couldn&apos;t be loaded.</p>
      <button type="button" className="quiet" onClick={() => taste.tryAgain()}>
        Try again
      </button>
    </>
  );
}
