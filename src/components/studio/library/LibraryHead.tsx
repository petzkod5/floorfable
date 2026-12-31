import type { ReactNode, Ref } from "react";

import { MAX_FABLES } from "../../../lib/fable.ts";
import { AddIcon } from "../../Icons.tsx";
import { PopupButton } from "../../PopupButton.tsx";
import type { FableOpener } from "../use-fable-opener.ts";
import type { Homes } from "../use-homes.ts";
import { NewHome } from "./NewHome.tsx";

type LibraryHeadProps = {
  heading: Ref<HTMLHeadingElement>;
  count: number;
  query: string;
  homes: Homes;
  opener: FableOpener;
  onSearch: (query: string) => void;
};

const WORTH_SEARCHING = 5;

export function LibraryHead({ heading, count, query, homes, opener, onSearch }: LibraryHeadProps): ReactNode {
  return (
    <div className="library-head">
      <h1 ref={heading} tabIndex={-1}>
        Your Fables
      </h1>
      {count > 0 && (
        <p>
          {count} of {MAX_FABLES} used
        </p>
      )}
      {count >= WORTH_SEARCHING && (
        <input
          type="search"
          aria-label="Search your Fables"
          placeholder="Search"
          value={query}
          onChange={({ target }) => onSearch(target.value)}
        />
      )}
      {count > 0 && (
        <PopupButton
          look="primary"
          label="New home"
          place="below-end"
          renderFace={() => (
            <>
              <AddIcon />
              <span>New home</span>
            </>
          )}
          renderContent={(close) => <NewHome homes={homes} opener={opener} onChosen={close} />}
        />
      )}
    </div>
  );
}
