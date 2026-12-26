import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, ClipboardEvent, FocusEvent, ReactNode } from "react";

import { pastedDate } from "./pasted-date.ts";

type DateFieldProps = { date: string; onChange: (date: string) => void };

const FIRST_DATE = "1950-01-01";
const LAST_DATE = "2050-12-31";

export function DateField({ date, onChange }: DateFieldProps): ReactNode {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [isUnfinished, setIsUnfinished] = useState(false);

  useEffect(() => showDate(field.current, date), [date]);

  function type({ target }: ChangeEvent<HTMLInputElement>): void {
    const isDate = target.validity.valid;
    setIsUnfinished(!isDate);
    if (isDate) {
      onChange(target.value);
    }
  }

  function paste(event: ClipboardEvent<HTMLInputElement>): void {
    const pasted = pastedDate(event.clipboardData.getData("text"));
    if (pasted !== null && pasted >= FIRST_DATE && pasted <= LAST_DATE) {
      event.preventDefault();
      showDate(event.currentTarget, pasted);
      setIsUnfinished(false);
      onChange(pasted);
    }
  }

  function leave({ target }: FocusEvent<HTMLInputElement>): void {
    showDate(target, date);
    setIsUnfinished(false);
  }

  return (
    <div className="sun-field">
      <label htmlFor={id}>{isUnfinished ? "Date, 1950 to 2050" : "Date"}</label>
      <input
        ref={field}
        id={id}
        type="date"
        min={FIRST_DATE}
        max={LAST_DATE}
        required
        onChange={type}
        onPaste={paste}
        onBlur={leave}
      />
    </div>
  );
}

function showDate(field: HTMLInputElement | null, date: string): void {
  if (field && field.value !== date) {
    field.value = date;
  }
}
