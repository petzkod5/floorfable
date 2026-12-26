import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { backPanel, baysIn, BOARD, carcass, shelvesIn, splitInto } from "./carcass.ts";
import { colorOf, WOOD, shade } from "./general-colors.ts";
import { box } from "./part-shapes.ts";
import { onBothSides } from "./product-model.ts";
import type { Layer, ProductModel } from "./product-model.ts";

const BETWEEN_SHELVES = 0.36;
const BAY = 0.9;
const POST = 0.03;
const LOW = 0.95;
const JUST_A_SHELF = 0.35;

export function generalShelves(product: ShownProduct): ProductModel {
  const { title, width, height } = product;
  const color = colorOf(product, WOOD);
  return {
    layers: () => {
      if (/\b(?:wall|floating)\b/iu.test(title) || height < JUST_A_SHELF) {
        return wallShelves(product, color);
      }
      const isOpen = /\b(?:open|[eé]tag[eè]re|ladder|tower)\b/iu.test(title);
      const isClosed = /\b(?:book ?case|closed|cubby|cube|display)\b/iu.test(title) || (height < LOW && width > height);
      return isClosed && !isOpen ? closedShelves(product, color) : openShelves(product, color);
    },
  };
}

function openShelves({ width, depth, height }: ShownProduct, color: string): Layer[] {
  const columns = splitInto(width, BAY);
  const rows = splitInto(height, BETWEEN_SHELVES);
  const each = (width - POST) / columns;
  const foot = Math.min(0.1, height / 8);
  const between = (height - foot - BOARD) / rows;
  return [
    {
      color: shade(color, 0.8),
      finish: "wood",
      parts: Array.from({ length: columns + 1 }, (_, index) => (index - columns / 2) * each).flatMap((x) =>
        [-1, 1].map((side) => box([POST, height, POST], [x, 0, (side * (depth - POST)) / 2])),
      ),
    },
    {
      color,
      finish: "wood",
      parts: Array.from({ length: rows + 1 }, (_, index) =>
        box([width - 0.006, BOARD, depth - 0.006], [0, foot + index * between - (index === rows ? 0.003 : 0), 0]),
      ),
    },
  ];
}

function closedShelves({ width, depth, height }: ShownProduct, color: string): Layer[] {
  const plinth = Math.min(0.06, height / 8);
  const frame = { width, depth, bottom: plinth, top: height, columns: splitInto(width, BAY) };
  return [
    {
      color,
      finish: "wood",
      parts: [
        ...carcass(frame),
        ...shelvesIn(frame, baysIn(frame), splitInto(height - plinth, BETWEEN_SHELVES)),
        box([width - 0.03, plinth, depth - 0.04], [0, 0, 0]),
      ],
    },
    { color: shade(color, 0.7), finish: "wood", parts: [backPanel(frame)] },
  ];
}

function wallShelves({ width, depth, height }: ShownProduct, color: string): Layer[] {
  const rows = splitInto(height, BETWEEN_SHELVES);
  const board = Math.min(0.03, height / 3);
  const between = rows > 1 ? (height - board) / (rows - 1) : 0;
  const lowest = rows > 1 ? 0 : height - board;
  return [
    {
      color,
      finish: "wood",
      parts: Array.from({ length: rows }, (_, index) => box([width, board, depth], [0, lowest + index * between, 0])),
    },
    {
      color: shade(color, 0.6),
      finish: "wood",
      parts: onBothSides((side) => [
        box([0.03, height - 0.004, 0.02], [side * width * 0.36, 0.002, -depth / 2 + 0.012]),
      ]),
    },
  ];
}
