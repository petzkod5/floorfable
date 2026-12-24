import type { ReactNode } from "react";

import { MAX_TITLE } from "../../../lib/fable.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { describeHomeSize } from "../describe-size.ts";
import type { Home } from "../home.ts";

type HomeNameProps = { home: Home; units: Units; onRename: (title: string) => void };

export function HomeName({ home, units, onRename }: HomeNameProps): ReactNode {
  return (
    <div className="home-name">
      <label htmlFor="home-name">Name</label>
      <input
        id="home-name"
        type="text"
        autoComplete="off"
        value={home.title}
        maxLength={MAX_TITLE}
        onChange={(event) => onRename(event.target.value)}
      />
      <p>{describeHomeSize(home, units)}</p>
    </div>
  );
}
