export type ArmShape = "box" | "soft" | "sloped" | "rolled";
export type LegShape = "hidden" | "block" | "tapered" | "plinth";
export type SeatStyle = {
  arm: ArmShape;
  armWidth: number;
  armHeight: number;
  legs: LegShape;
  legHeight: number;
  looseness: number;
  cushionWidth: number;
  color: string;
  wood: string;
};

const LINEN = "#b9afa2";
const WALNUT = "#5f4230";
const OAK = "#c39a6b";

const BOXY: SeatStyle = {
  arm: "box",
  armWidth: 0.17,
  armHeight: 0.72,
  legs: "hidden",
  legHeight: 0.04,
  looseness: 0.6,
  cushionWidth: 0.72,
  color: LINEN,
  wood: WALNUT,
};
const SLIM: SeatStyle = { ...BOXY, armWidth: 0.11, legs: "tapered", legHeight: 0.16 };
const SOFT: SeatStyle = { ...BOXY, arm: "soft", armWidth: 0.24, looseness: 1 };
const SLOPED: SeatStyle = { ...BOXY, arm: "sloped", armWidth: 0.12, armHeight: 0.88, legs: "block", legHeight: 0.08 };
const ROLLED: SeatStyle = { ...BOXY, arm: "rolled", armWidth: 0.16, legs: "tapered", legHeight: 0.13, wood: OAK };

export const PLAIN_SEAT = { ...SLIM, armWidth: 0.14, legs: "block", legHeight: 0.08 } satisfies SeatStyle;

const LINES: [string, SeatStyle][] = [
  ["medley:Rio Grand", { ...BOXY, armWidth: 0.24, legs: "block", legHeight: 0.05, cushionWidth: 0.95 }],
  ["medley:Rio", { ...BOXY, armWidth: 0.13, legs: "block", legHeight: 0.05, cushionWidth: 0.95 }],
  ["medley:Blumen", { ...SOFT, armWidth: 0.28 }],
  ["medley:Franklin", { ...BOXY, armWidth: 0.12, looseness: 1, cushionWidth: 0.95 }],
  ["medley:Thatcher", { ...BOXY, looseness: 1 }],
  ["medley:Idan", { ...BOXY, legs: "block", legHeight: 0.06 }],
  ["medley:Mota", { ...SLIM, cushionWidth: 0.95 }],
  ["medley:Zavis", SLIM],
  ["medley:Lala", SLIM],
  ["medley:Dekayess", { ...SLIM, armWidth: 0.09, cushionWidth: 0.95 }],
  ["medley:Gio", { ...SLIM, looseness: 1 }],
  ["medley:Kirnik", { ...SLIM, legs: "plinth", legHeight: 0.14 }],
  ["medley:Noah", { ...SLIM, legHeight: 0.2 }],
  ["medley:Meera", SLOPED],
  ["medley:Kaydan", { ...SLOPED, legs: "tapered", legHeight: 0.16, cushionWidth: 0.95 }],
  ["medley:Jules", { ...SLOPED, legs: "hidden", legHeight: 0.03 }],
  ["medley:Emma", SLOPED],
  ["floyd:Form", { ...BOXY, armWidth: 0.28, armHeight: 0.85, looseness: 0.2 }],
  ["floyd:Soft Serve", { ...SOFT, armWidth: 0.28, armHeight: 0.85, looseness: 0.7 }],
  ["floyd:SS Lounge", { ...SOFT, armWidth: 0.28, armHeight: 0.85, looseness: 0.7 }],
  ["floyd:Sink Down", SOFT],
  ["floyd:SD Lounge", SOFT],
  ["albany-park:Kova Box", BOXY],
  ["albany-park:Kova Pillow", { ...BOXY, looseness: 1.2 }],
  ["albany-park:Lido", { ...SLIM, wood: OAK }],
  ["albany-park:Barton", { ...BOXY, armWidth: 0.24, legs: "block", legHeight: 0.06, cushionWidth: 0.95 }],
  ["maiden-home:Warren", { ...BOXY, armWidth: 0.12, cushionWidth: 0.95 }],
  ["maiden-home:Varick", { ...SOFT, armWidth: 0.2, armHeight: 0.66, cushionWidth: 0.95 }],
  ["maiden-home:Blair", { ...BOXY, armWidth: 0.26, legs: "block", legHeight: 0.07, wood: OAK, cushionWidth: 0.95 }],
  ["maiden-home:Nicola", { ...SOFT, legs: "plinth", legHeight: 0.05, wood: OAK, cushionWidth: 0.95 }],
  ["maiden-home:Breuer", { ...BOXY, armWidth: 0.3, armHeight: 0.6, looseness: 1 }],
  ["maiden-home:Forma", { ...SOFT, armWidth: 0.22, looseness: 0.4 }],
  ["maiden-home:Marcello", { ...SOFT, looseness: 0.4, cushionWidth: 0.95 }],
  ["maiden-home:Jones", SOFT],
  ["maiden-home:Chelsea", { ...SOFT, armWidth: 0.3, armHeight: 0.92, looseness: 0.3 }],
  ["maiden-home:Oliver", { ...SOFT, armHeight: 0.75 }],
  ["maiden-home:Vera", { ...SOFT, armHeight: 0.8 }],
  ["maiden-home:Alpe", { ...SOFT, armHeight: 0.85 }],
  ["maiden-home:Separa", { ...BOXY, armWidth: 0.12, armHeight: 0.8, looseness: 0.3 }],
  ["maiden-home:Henri", { ...BOXY, armHeight: 0.95, looseness: 0.3 }],
  ["maiden-home:Otto", { ...BOXY, armHeight: 0.95, legHeight: 0.14, looseness: 0.3, cushionWidth: 0.95 }],
  ["maiden-home:Anders", { ...BOXY, armHeight: 0.7, legs: "tapered", legHeight: 0.2, wood: OAK, looseness: 0.2 }],
  ["maiden-home:Sullivan", { ...SLOPED, wood: OAK }],
  ["maiden-home:Lenox", { ...SLOPED, looseness: 1, wood: OAK }],
  ["maiden-home:Leonard", { ...SLOPED, looseness: 1, legs: "hidden", legHeight: 0.03 }],
  ["maiden-home:Dune", { ...BOXY, armWidth: 0.12, armHeight: 0.85, looseness: 1.2 }],
  ["maiden-home:Carmine", { ...ROLLED, cushionWidth: 0.95 }],
  ["maiden-home:Perry", { ...SLOPED, legs: "tapered", legHeight: 0.14 }],
  ["maiden-home:Kaye", { ...SLIM, legHeight: 0.22 }],
  ["burrow:Nomad", SLIM],
  ["burrow:Mercer", { ...SLIM, legHeight: 0.13 }],
  ["burrow:Field", { ...SLIM, arm: "sloped", legHeight: 0.18 }],
  ["burrow:Ember", SLIM],
  ["burrow:Range", { ...SOFT, legs: "tapered", legHeight: 0.13 }],
  ["burrow:Russet", { ...SOFT, armWidth: 0.2 }],
  ["burrow:Union", { ...BOXY, armWidth: 0.2, looseness: 1 }],
  ["burrow:Span", BOXY],
  ["burrow:Shift", { ...BOXY, armWidth: 0.12 }],
  ["burrow:Relay", { ...SOFT, armWidth: 0.16, legs: "tapered", legHeight: 0.18, wood: "#d8d5cf" }],
  ["burrow:Cove", { ...BOXY, legs: "plinth", legHeight: 0.16, wood: OAK }],
];

export function seatStyleOf(store: string, title: string): SeatStyle | null {
  const design = title.replace(/^The /u, "").replace(/^(?:Two|Three|Four|Five|Six)-Piece /u, "");
  const line = LINES.find(([name]) => `${store}:${design} `.startsWith(`${name} `));
  return line ? line[1] : null;
}
