import { describe, expect, it } from "vitest";

import type { User } from "../../lib/user.ts";
import { StudioFrame as frameFor } from "./StudioFrame.tsx";

const ann: User = { id: "ann", email: "ann@example.com", role: "user" };
const bob: User = { id: "bob", email: "bob@example.com", role: "user" };

describe("the studio when someone else signs in", () => {
  it("starts afresh, so nothing stays open for the next person", () => {
    const frames = [ann, bob, { ...ann }].map((user) => frameFor({ user, fables: [] }));

    expect(frames).toMatchObject([{ key: "ann" }, { key: "bob" }, { key: "ann" }]);
  });
});
