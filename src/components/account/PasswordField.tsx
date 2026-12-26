import { useId, useState } from "react";
import type { ReactNode } from "react";

import { MAX_PASSWORD, MIN_PASSWORD } from "../../lib/auth-messages.ts";
import { EyeIcon, EyeOffIcon } from "../Icons.tsx";

type PasswordFieldProps = {
  label: string;
  isNew: boolean;
  isLocked: boolean;
  value: string;
  errorId: string | undefined;
  onChange: (password: string) => void;
};

export function PasswordField(props: PasswordFieldProps): ReactNode {
  const { label, isNew, isLocked, value, errorId, onChange } = props;
  const id = useId();
  const ruleId = useId();
  const [isShown, setIsShown] = useState(false);
  return (
    <div className="field">
      <div className="label-row">
        <label htmlFor={id}>{label}</label>
        {isNew && <span id={ruleId}>At least {MIN_PASSWORD} characters</span>}
      </div>
      <div className="control">
        <input
          id={id}
          type={isShown ? "text" : "password"}
          name="password"
          autoComplete={isNew ? "new-password" : "current-password"}
          placeholder={isNew ? undefined : "Your password"}
          required
          readOnly={isLocked}
          minLength={isNew ? MIN_PASSWORD : undefined}
          maxLength={MAX_PASSWORD}
          aria-invalid={errorId !== undefined}
          aria-describedby={isNew ? listIds(ruleId, errorId) : errorId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="reveal"
          aria-pressed={isShown}
          aria-label="Show password"
          onClick={() => setIsShown(!isShown)}
        >
          {isShown ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  );
}

function listIds(...ids: (string | undefined)[]): string {
  return ids.filter((id) => id !== undefined).join(" ");
}
