import type { ReactNode } from "react";

type ChoiceProps = { asksToChange: boolean; mayChange: boolean; onChoose: (mayChange: boolean) => void };

export function ChoiceOfAccess({ asksToChange, mayChange, onChoose }: ChoiceProps): ReactNode {
  return (
    <fieldset className="access">
      <legend>What may it do?</legend>
      <label>
        <input type="radio" name="access" checked={!mayChange} onChange={() => onChoose(false)} />
        <span>
          <strong>Only look</strong>
          See all your homes, with their names, plans, furniture and settings.
        </span>
      </label>
      {asksToChange && (
        <label>
          <input type="radio" name="access" checked={mayChange} onChange={() => onChoose(true)} />
          <span>
            <strong>Look and change</strong>
            Also furnish, paint and rename them, start and delete Fables, and have a plan read again.
          </span>
        </label>
      )}
    </fieldset>
  );
}
