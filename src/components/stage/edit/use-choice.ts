import { useMemo, useRef, useState } from "react";

import type { PaintTarget } from "../../../lib/plan/paint/coats.ts";
import type { Choice, Editing, Editor } from "./editing.ts";

export function useChoice(editor: Editor | null): Editing | null {
  const [choice, setChoice] = useState<Choice | null>(null);
  const aimedAt = useRef<PaintTarget | null>(null);
  return useMemo(() => editor && { editor, choice, aimedAt, onChoice: setChoice }, [editor, choice]);
}
