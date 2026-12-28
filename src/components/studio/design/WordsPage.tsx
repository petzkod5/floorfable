import type { ReactNode } from "react";

import { MOST_AVOIDED, MOST_NOTES } from "../../../lib/design/taste.ts";
import type { PageProps } from "./page-props.ts";

export function WordsPage({ taste: { avoid, notes }, change }: PageProps): ReactNode {
  return (
    <>
      <label className="design-field">
        Things to avoid
        <textarea
          rows={2}
          maxLength={MOST_AVOIDED}
          value={avoid}
          onChange={({ target }) => change({ avoid: target.value })}
        />
      </label>
      <label className="design-field">
        Anything else Claude should know
        <textarea
          rows={4}
          maxLength={MOST_NOTES}
          value={notes}
          onChange={({ target }) => change({ notes: target.value })}
        />
      </label>
      <p className="setting-note">
        {notes.length} of {MOST_NOTES} characters. Claude reads this, so leave out names and addresses.
      </p>
    </>
  );
}
