import type { ReactNode } from "react";

import { inWords } from "./describe-taste.ts";

type ChoiceListProps<Value> = {
  label: string;
  options: readonly Value[];
  chosen: Value[];
  onChange: (chosen: Value[]) => void;
};

export function ChoiceList<Value extends string>(props: ChoiceListProps<Value>): ReactNode {
  const { label, options, chosen, onChange } = props;
  return (
    <fieldset className="choice-list">
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option}>
          <input
            type="checkbox"
            checked={chosen.includes(option)}
            onChange={({ target }) =>
              onChange(target.checked ? [...chosen, option] : chosen.filter((one) => one !== option))
            }
          />
          {inWords(option)}
        </label>
      ))}
    </fieldset>
  );
}
