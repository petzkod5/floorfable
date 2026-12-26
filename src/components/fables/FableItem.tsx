import { useRef, useState } from "react";
import type { ReactNode } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import { RemoveIcon } from "../Icons.tsx";
import { stayOnEscape } from "../stay-on-escape.ts";
import { takeFocus } from "../take-focus.ts";
import { useFocusHeir } from "../use-focus-heir.ts";
import { describeSaved } from "./describe-saved.ts";
import { FableThumbnail } from "./FableThumbnail.tsx";

type FableItemProps = {
  fable: FableSummary;
  id: string;
  heir: string;
  isShown: boolean;
  busy: boolean;
  onOpen: () => void;
  onDelete: () => void;
};

export function FableItem({ fable, id, heir, isShown, busy, onOpen, onDelete }: FableItemProps): ReactNode {
  const item = useRef<HTMLLIElement>(null);
  useFocusHeir(item, heir);
  return (
    <li ref={item} id={id} aria-current={isShown ? "true" : undefined}>
      <button type="button" className="open" disabled={busy} onClick={onOpen}>
        <FableThumbnail fable={fable} />
        <strong>{fable.title}</strong>
        <span>{isShown ? "On show" : describeSaved(fable.updatedAt)}</span>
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
      className="quiet bin"
      aria-label={`Delete ${title}`}
      onClick={() => setQuestion("asked")}
    >
      <RemoveIcon />
    </button>
  );
}
