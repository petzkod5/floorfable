import { useState } from "react";

import { hasSameContent } from "./indoor-light/same-content.ts";

export function useSameContent<Value>(value: Value): Value {
  const [kept, setKept] = useState(value);
  if (kept === value || hasSameContent(kept, value)) {
    return kept;
  }
  setKept(value);
  return value;
}
