import { useRef, useState } from "react";
import type { ReactNode } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import { stayOnEscape } from "../stay-on-escape.ts";
import { takeFocus } from "../take-focus.ts";
import { useFocusHeir } from "../use-focus-heir.ts";

type FableItemProps = {
  fable: FableSummary;
  id: string;
  heir: string;
  isShown: boolean;
  busy: boolean;
  onOpen: () => void;
  onDelete: () => void;
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function FableItem({ fable, id, heir, isShown, busy, onOpen, onDelete }: FableItemProps): ReactNode {
  const item = useRef<HTMLLIElement>(null);
  useFocusHeir(item, heir);
  return (
    <li ref={item} id={id} aria-current={isShown ? "true" : undefined}>
      <button type="button" className="open" disabled={busy} onClick={onOpen}>
        <strong>{fable.title}</strong>
        <span>{isShown ? "On show" : `Saved ${dateFormat.format(fable.updatedAt)}`}</span>
      </button>
      <DeleteButton title={fable.title} busy={busy} onDelete={onDelete} />
    </li>
  );
}

function DeleteButton({ title, busy, onDelete }: { title: string; busy: boolean; onDelete: () => void }): ReactNode {
  const [question, setQuestion] = useState<"unasked" | "asked" | "kept">("unasked");
  return question === "asked" ? (
    <div ref={stayOnEscape(() => setQuestion("kept"))} className="sure" role="group" aria-label={`Delete ${title}?`}>
      <button type="button" className="danger" aria-disabled={busy} onClick={busy ? undefined : onDelete}>
        Delete
      </button>
      <button ref={takeFocus} type="button" className="link" onClick={() => setQuestion("kept")}>
        Keep
      </button>
    </div>
  ) : (
    <button
      ref={question === "kept" ? takeFocus : null}
      type="button"
      className="link"
      aria-label={`Delete ${title}`}
      onClick={() => setQuestion("asked")}
    >
      Delete
    </button>
  );
}
