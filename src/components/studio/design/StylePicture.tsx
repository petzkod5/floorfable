import type { ReactNode } from "react";

import type { Style } from "../../../lib/design/taste.ts";

type Shape = [fill: string, path: string];
type Scene = { wall: string; floor: string; shapes: Shape[] };

const SOFA_LOW = "M22 44h52v-9q0-3-3-3H25q-3 0-3 3Zm-5-7h7v14h48V37h7v18H17Z";
const SOFA_ROUND = "M24 45V34q0-7 7-7h34q7 0 7 7v11Zm-8-5q0-4 4-4t4 4v7h48v-7q0-4 4-4t4 4v14H16Z";
const SOFA_WAVY = "M22 44V32q8-9 26-9t26 9v12Zm-7-4q0-6 6-6t5 6v6h44v-6q0-6 5-6t6 6v13H15Z";
const LEGS_SHORT = "M21 53h3v6h-3Zm51 0h3v6h-3Z";
const LEGS_SPLAYED = "M23 53h4l-4 9h-2Zm46 0h4l2 9h-2Z";
const LAMP_ARC = "M94 60V26q0-15-15-15v2q13 0 13 13v34ZM72 14h14l-3 7h-8Z";
const LAMP_STANDING = "M90 60V25h2v35Zm-6-49h14l3 14H81Z";
const PICTURE = "M34 4h28v15H34Z";
const RUG = "M10 62h76l6 6H4Z";
const PLANT = "M98 60h12l-2 8h-8Zm5 0q-8-9-7-19 7 6 8 14 0-14 7-22 4 14-5 27Z";

const SCENES: Record<Style, Scene> = {
  modern: {
    wall: "#d9dcdf",
    floor: "#a3a7ac",
    shapes: [
      ["#33383f", SOFA_LOW],
      ["#15181c", LEGS_SHORT],
      ["#15181c", LAMP_ARC],
      ["#e4572e", PICTURE],
    ],
  },
  scandinavian: {
    wall: "#f3f1ec",
    floor: "#dcc6a4",
    shapes: [
      ["#ffffff", RUG],
      ["#a9b8c2", SOFA_ROUND],
      ["#c89f6a", LEGS_SPLAYED],
      ["#5e8468", PLANT],
    ],
  },
  japandi: {
    wall: "#e6ddd0",
    floor: "#b99b78",
    shapes: [
      ["#f3ecdf", SOFA_LOW],
      ["#6b4c33", LEGS_SHORT],
      ["#fbf6ea", "M82 8h20v18H82Z"],
      ["#59684f", PLANT],
    ],
  },
  "mid-century": {
    wall: "#e9dcc2",
    floor: "#a8683b",
    shapes: [
      ["#d08c2b", SOFA_ROUND],
      ["#5c3218", LEGS_SPLAYED],
      ["#5c3218", LAMP_STANDING],
      ["#2f7f7a", PICTURE],
    ],
  },
  industrial: {
    wall: "#9a5a45",
    floor: "#6d6f72",
    shapes: [
      ["#7d4130", "M0 10h120v1H0Zm0 12h120v1H0Zm0 12h120v1H0Z"],
      ["#5b3a26", SOFA_LOW],
      ["#17191b", LEGS_SHORT],
      ["#17191b", "M47 0h2v9h-2Zm-6 9h14l4 8H37Z"],
    ],
  },
  traditional: {
    wall: "#cfd6c6",
    floor: "#7b4a2d",
    shapes: [
      ["#8f2f35", RUG],
      ["#2d4668", SOFA_WAVY],
      ["#4a2a17", LEGS_SHORT],
      ["#c9a24d", LAMP_STANDING],
      ["#c9a24d", PICTURE],
    ],
  },
  rustic: {
    wall: "#e8dfce",
    floor: "#8a5f3a",
    shapes: [
      ["#6a4526", "M0 0h120v6H0Zm4 6h7v54H4Z"],
      ["#b9a78c", SOFA_WAVY],
      ["#4f321b", LEGS_SHORT],
      ["#5b7048", PLANT],
    ],
  },
  coastal: {
    wall: "#dcebf1",
    floor: "#e5d6b8",
    shapes: [
      ["#7fb0c6", PICTURE],
      ["#ffffff", SOFA_ROUND],
      ["#c5a578", LEGS_SHORT],
      ["#ffffff", RUG],
      ["#4f8f86", PLANT],
    ],
  },
  bohemian: {
    wall: "#f0d9c4",
    floor: "#b47a4e",
    shapes: [
      ["#c2413b", RUG],
      ["#7a3f6d", SOFA_WAVY],
      ["#e0a030", PICTURE],
      ["#1f7a72", "M30 32h12v12H30Z"],
      ["#3f7a45", PLANT],
    ],
  },
};

export function StylePicture({ name }: { name: Style }): ReactNode {
  const { wall, floor, shapes } = SCENES[name];
  return (
    <svg viewBox="0 0 120 72" aria-hidden="true">
      <path fill={wall} d="M0 0h120v60H0Z" />
      <path fill={floor} d="M0 58h120v14H0Z" />
      {shapes.map(([fill, path]) => (
        <path key={path} fill={fill} d={path} />
      ))}
    </svg>
  );
}
