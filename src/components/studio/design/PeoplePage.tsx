import type { ReactNode } from "react";

import { FULLNESS, HOUSEHOLD } from "../../../lib/design/taste.ts";
import { ChoiceList } from "./ChoiceList.tsx";
import { inWords } from "./describe-taste.ts";
import type { PageProps } from "./page-props.ts";

export function PeoplePage({ taste: { household, fullness }, change }: PageProps): ReactNode {
  return (
    <>
      <ChoiceList
        label="Choose all that fit"
        options={HOUSEHOLD}
        chosen={household}
        onChange={(next) => change({ household: next })}
      />
      <fieldset className="choice-list">
        <legend>How full should the rooms be?</legend>
        {[null, ...FULLNESS].map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="fullness"
              checked={fullness === option}
              onChange={() => change({ fullness: option })}
            />
            {option === null ? "No preference" : inWords(option)}
          </label>
        ))}
      </fieldset>
    </>
  );
}
