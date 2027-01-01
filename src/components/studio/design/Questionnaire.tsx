import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import { takeFocus } from "../../take-focus.ts";
import { BudgetPage } from "./BudgetPage.tsx";
import { describeSaving } from "./describe-taste.ts";
import { useDesigner } from "./designer-context.ts";
import { LooksPage } from "./LooksPage.tsx";
import { PeoplePage } from "./PeoplePage.tsx";
import { RoomsPage } from "./RoomsPage.tsx";
import { StylesPage } from "./StylesPage.tsx";
import { WordsPage } from "./WordsPage.tsx";

const PAGES = [
  { title: "Which styles do you like?", Page: StylesPage },
  { title: "Colors and materials", Page: LooksPage },
  { title: "Who lives here?", Page: PeoplePage },
  { title: "What is each room for?", Page: RoomsPage },
  { title: "Your budget", Page: BudgetPage },
  { title: "Anything else?", Page: WordsPage },
];
const LAST = PAGES.length - 1;

export function Questionnaire({ onDone }: { onDone: () => void }): ReactNode {
  const { taste, homes } = useDesigner();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  const { title, Page } = itemAt(PAGES, step);

  useEffect(() => {
    if (shown.current !== step) {
      takeFocus(heading.current);
    }
    shown.current = step;
  }, [step]);

  return (
    <>
      <p className="setting-note">
        Question {step + 1} of {PAGES.length}. Skip any you like.
      </p>
      <h3 ref={heading} tabIndex={-1}>
        {title}
      </h3>
      <Page taste={taste.profile.answers} home={homes.home} change={taste.change} />
      <p className="setting-note" role="status">
        {describeSaving(taste)}
      </p>
      <Steps step={step} onStep={setStep} onDone={onDone} />
    </>
  );
}

type StepsProps = { step: number; onStep: (step: number) => void; onDone: () => void };

function Steps({ step, onStep, onDone }: StepsProps): ReactNode {
  const isLast = step === LAST;
  return (
    <div className="design-steps">
      <button type="button" className="quiet" onClick={() => (step === 0 ? onDone() : onStep(step - 1))}>
        Back
      </button>
      {!isLast && (
        <button type="button" className="quiet" onClick={onDone}>
          Finish later
        </button>
      )}
      <button type="button" className="quiet next" onClick={() => (isLast ? onDone() : onStep(step + 1))}>
        {isLast ? "Finish" : "Next"}
      </button>
    </div>
  );
}
