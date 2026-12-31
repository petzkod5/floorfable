import { useState } from "react";

import type { ListedPerson } from "../../lib/people.ts";

const ROWS_AT_ONCE = 100;

type Listing = { people: ListedPerson[]; question: string; chosenId: string | null };
type FirstRows = { rows: ListedPerson[]; limit: number; showMore: () => void };

export function useFirstRows({ people, question, chosenId }: Listing): FirstRows {
  const [state, setState] = useState({ question, limit: ROWS_AT_ONCE, keptId: chosenId });
  const { limit, keptId } = state;

  if (question !== state.question) {
    setState({ question, limit: ROWS_AT_ONCE, keptId: chosenId });
  } else if (chosenId !== null && chosenId !== keptId) {
    setState({ question, limit, keptId: chosenId });
  }

  return {
    rows: people.filter(({ id }, index) => index < limit || id === keptId),
    limit,
    showMore: () => setState({ question, limit: limit + ROWS_AT_ONCE, keptId }),
  };
}
