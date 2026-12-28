import { designSchema } from "../design/design.ts";
import { withDesign } from "../design/with-design.ts";
import { defineHomeChange } from "./action.ts";

export const DESIGN_ACTIONS = {
  "keep-design": defineHomeChange(
    {
      description: "Puts the furniture of a design into the rooms it was made for, in place of what may go.",
      input: designSchema.pick({ pieces: true, startOver: true }),
    },
    (home, design) => ({
      refusal: null,
      home: withDesign(home, design).home,
      change: { words: "kept the design", storey: null, ids: design.pieces.map(({ piece }) => piece.id) },
    }),
  ),
};
