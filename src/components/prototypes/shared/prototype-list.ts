export const PROTOTYPES = [
  { name: "viewfinder", title: "Viewfinder" },
  { name: "paper", title: "Paper" },
  { name: "one-line", title: "One line" },
  { name: "inside", title: "Inside" },
  { name: "rooms", title: "Rooms" },
  { name: "live-plan", title: "Live plan" },
] as const;

export type PrototypeName = (typeof PROTOTYPES)[number]["name"];
