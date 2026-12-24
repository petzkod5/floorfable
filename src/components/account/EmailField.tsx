import { useId } from "react";
import type { ReactNode } from "react";

type EmailFieldProps = {
  acceptsUsername?: boolean;
  value: string;
  errorId: string | undefined;
  onChange: (email: string) => void;
};

export function EmailField({ acceptsUsername = false, value, errorId, onChange }: EmailFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>Email</label>
      <div className="control">
        <input
          id={id}
          type={acceptsUsername ? "text" : "email"}
          autoCapitalize="none"
          name="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
          aria-invalid={errorId !== undefined}
          aria-describedby={errorId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}
