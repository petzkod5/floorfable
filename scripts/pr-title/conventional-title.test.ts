import { describe, expect, it } from "vitest";

import { isConventionalTitle } from "./conventional-title.ts";

describe("checking a pull request's title", () => {
  it.each([
    "feat: join floors with stairs",
    "fix(sky): keep the sun where the shadows say it is",
    "feat(api)!: rename the Fables route",
    "chore(main): release 0.1.0",
  ])("accepts %s", (title) => {
    expect(isConventionalTitle(title)).toBe(true);
  });

  it.each(["", "Open on the sign-in page", "Feat: join floors with stairs", "feat: ", "feat (sky): add clouds"])(
    "refuses %j",
    (title) => {
      expect(isConventionalTitle(title)).toBe(false);
    },
  );
});
