import { randomUUID } from "node:crypto";

import { keepWithin } from "../../../lib/design/budget.ts";
import type { DesignedPiece } from "../../../lib/design/design.ts";
import { placeDesign } from "../../../lib/design/place-design.ts";
import type { Budget } from "../../../lib/design/taste.ts";
import { away } from "../../../lib/plan/path.ts";
import { formatPrice } from "../../../lib/store-furniture.ts";
import { offersIn } from "./choice.ts";
import type { ChosenPiece, Rejected, Round } from "./choice.ts";
import type { DesignHome } from "./open-home.ts";
import type { Need, Offer } from "./shopping.ts";

type Standing = Round["standing"][number];

const MOST_PIECES = 150;
const LONGEST_REASON = 300;

export function judgeChoice(home: DesignHome, needs: Need[], standing: Standing[], chosen: ChosenPiece[]): Round {
  const offers = offersIn(needs);
  const unknown: Rejected[] = [];
  const wanted = new Map(standing.map((one) => [one.piece.piece.id, one]));
  for (const one of chosen.slice(0, MOST_PIECES)) {
    const piece = toPiece(home, offers, one);
    if (typeof piece === "string") {
      unknown.push({ ...one, because: piece, isTooMuch: false });
    } else {
      wanted.set(piece.piece.id, { chosen: one, piece });
    }
  }
  const { standing: fitting, rejected } = check(home, wanted);
  return { standing: fitting, rejected: [...unknown, ...rejected] };
}

function check({ house, order }: DesignHome, wanted: Map<string, Standing>): Round {
  const { budget } = order.taste;
  const pieces = [...wanted.values()].map(({ piece }) => piece);
  const { placed, refused } = placeDesign(house, pieces, { startOver: order.startOver, mayNudge: true });
  const { within, beyond } = keepWithin(placed, budget?.amount ?? null);
  const chosenAs = ({ piece }: DesignedPiece): ChosenPiece[] => {
    const known = wanted.get(piece.id);
    return known ? [known.chosen] : [];
  };
  return {
    standing: within.flatMap((piece) =>
      chosenAs(piece).map((chosen) => ({ piece, chosen: { ...chosen, ...placeIn(house, piece) } })),
    ),
    rejected: [
      ...refused.flatMap(({ piece, because }) =>
        chosenAs(piece).map((chosen) => ({ ...chosen, because, isTooMuch: false })),
      ),
      ...beyond.flatMap((piece) =>
        chosenAs(piece).map((chosen) => ({ ...chosen, because: describeBudget(budget), isTooMuch: true })),
      ),
    ],
  };
}

function placeIn({ levels }: DesignHome["house"], { storey, piece }: DesignedPiece): Pick<ChosenPiece, "x" | "z"> {
  const level = levels.find((one) => one.storey === storey);
  return level ? away(piece.at, level.shift, 1) : piece.at;
}

function describeBudget(budget: Budget | null): string {
  return budget ? `That passes the budget of ${formatPrice({ price: budget.amount, currency: budget.currency })}` : "";
}

function toPiece(home: DesignHome, offers: Map<string, Offer>, chosen: ChosenPiece): DesignedPiece | string {
  const room = home.rooms.find(({ id }) => id === chosen.room);
  const offer = offers.get(chosen.offer);
  if (!room || !offer) {
    return room ? "There is no such offer in the list" : "There is no such room in the list";
  }
  const { product, option, price } = offer;
  const { x: width, y: height, z: depth } = option.sceneSize;
  const { level, index } = room;
  return {
    storey: level.storey,
    room: index,
    price,
    reason: chosen.reason.trim().slice(0, LONGEST_REASON),
    piece: {
      id: randomUUID(),
      kind: "product",
      productId: product.id,
      optionId: option.id,
      title: product.title,
      size: { width, height, depth },
      look: { category: product.category.slug, color: null },
      at: away({ x: chosen.x, z: chosen.z }, level.shift, -1),
      angle: (chosen.angle * Math.PI) / 180,
      placedBy: "designer",
    },
  };
}
