import type { KeyboardEvent, ReactNode } from "react";

import { useSingleKeys } from "../../single-keys.ts";
import { SearchIcon } from "../ToolIcons.tsx";
import { FIND_FIELD } from "./bench-place.ts";
import type { Finding } from "./use-finding.ts";

const STEPS = new Map([
  ["ArrowDown", 1],
  ["ArrowUp", -1],
]);

export function FindField({ finding }: { finding: Finding }): ReactNode {
  const { text, query, found, at, search, step, run } = finding;
  const hasSingleKeys = useSingleKeys();

  function press(event: KeyboardEvent<HTMLInputElement>): void {
    const by = STEPS.get(event.key);
    if (by !== undefined) {
      event.preventDefault();
      step(by);
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
      run(found[at]);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      search("");
      event.currentTarget.blur();
    }
  }

  return (
    <label className="find-field">
      <SearchIcon />
      <input
        id={FIND_FIELD}
        type="search"
        aria-label="Find a tool, a room or a piece of furniture"
        placeholder="Find"
        autoComplete="off"
        value={text}
        onChange={({ target }) => search(target.value)}
        onKeyDown={press}
      />
      {text === "" && hasSingleKeys && <kbd>/</kbd>}
      <span className="sr-only" role="status">
        {query !== "" && describeFound(found.length, found[at]?.label)}
      </span>
    </label>
  );
}

function describeFound(count: number, chosen: string | undefined): string {
  return chosen === undefined ? "Nothing found" : `${count} found. Enter chooses ${chosen}`;
}
