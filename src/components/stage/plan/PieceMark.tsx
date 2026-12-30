import { memo } from "react";
import type { ReactNode } from "react";

import { cornerFront, isCorner } from "../../../lib/plan/furniture/cabinets.ts";
import type { ShownCabinet, ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { fillerOutline } from "../../../lib/plan/furniture/filler-outline.ts";
import { ApplianceMark, CooktopMark } from "./ApplianceMark.tsx";
import { BasinMarks } from "./BasinMarks.tsx";
import { classOf, pathAlong, pathAround, transformOf } from "./shapes.ts";
import { ShowerMark } from "./ShowerMark.tsx";

type PieceMarkProps = { id: string; label: string; piece: ShownPiece; isMisplaced: boolean };
type Drawn = { width: number; depth: number };
type PieceType = ShownPiece["type"];

const ROUND = new Set<PieceType>(["plant", "floor-lamp"]);
const SEATS = new Set<PieceType>(["sofa", "armchair"]);
const BASINS = new Set<PieceType>(["bathtub", "sink", "washbasin", "shower"]);
const CHAIRS_PER_SIDE = new Map<PieceType, number>([
  ["table-for-six", 3],
  ["table-for-four", 2],
  ["table-for-two", 1],
]);
const PILLOWS = new Map<PieceType, number>([
  ["double-bed", 2],
  ["single-bed", 1],
]);
const SQUARE = new Set<PieceType>(["cabinet", "appliance", "fitted-shower"]);
const CHAIR = 0.4;
const FRONT_LINE = 0.05;

export const PieceMark = memo<PieceMarkProps>(DrawnPiece, isSameDrawing);

function DrawnPiece({ id, label, piece, isMisplaced }: PieceMarkProps): ReactNode {
  return (
    <g
      className={isMisplaced ? `${classOf(piece)} misplaced` : classOf(piece)}
      data-piece={id}
      role="button"
      tabIndex={-1}
      aria-label={label}
      transform={transformOf(piece)}
    >
      <PieceShape piece={piece} />
    </g>
  );
}

function isSameDrawing({ piece, ...before }: PieceMarkProps, { piece: next, ...after }: PieceMarkProps): boolean {
  return (
    before.id === after.id &&
    before.label === after.label &&
    before.isMisplaced === after.isMisplaced &&
    piece.width === next.width &&
    piece.depth === next.depth &&
    kindOf(piece) === kindOf(next) &&
    fillersOf(piece) === fillersOf(next) &&
    classOf(piece) === classOf(next) &&
    transformOf(piece) === transformOf(next)
  );
}

function kindOf(piece: ShownPiece): string {
  if (piece.type === "appliance") {
    return piece.appliance;
  }
  if (piece.type === "fitted-shower") {
    const { type, entrance, fixedSide, bench, walledSides = [] } = piece;
    return [type, entrance, fixedSide, bench?.kind, bench?.side, ...walledSides.map(({ side }) => side)].join(" ");
  }
  return piece.type === "cabinet"
    ? `${piece.cabinet} ${piece.cooktop ?? ""} ${JSON.stringify(piece.vanity ?? null)}`
    : piece.type;
}

function fillersOf(piece: ShownPiece): string {
  return piece.type === "cabinet" ? JSON.stringify(piece.fillers ?? []) : "";
}

export function PieceShape({ piece }: { piece: ShownPiece }): ReactNode {
  const { type, width, depth } = piece;
  const chairs = CHAIRS_PER_SIDE.get(type);
  if (chairs !== undefined) {
    return <Table width={width} depth={depth} chairs={chairs} />;
  }
  if (ROUND.has(type)) {
    return <circle r={width / 2} />;
  }
  return (
    <>
      <rect x={-width / 2} y={-depth / 2} width={width} height={depth} rx={cornerOf(type)} />
      <Parts piece={piece} />
    </>
  );
}

function Parts({ piece }: { piece: ShownPiece }): ReactNode {
  if (piece.type === "cabinet") {
    return <CabinetParts cabinet={piece} />;
  }
  if (piece.type === "fitted-shower") {
    return <ShowerMark shower={piece} />;
  }
  return piece.type === "appliance" ? (
    <ApplianceMark appliance={piece} />
  ) : (
    <Details type={piece.type} width={piece.width} depth={piece.depth} />
  );
}

function cornerOf(type: PieceType): number {
  if (SQUARE.has(type)) {
    return 0;
  }
  return SEATS.has(type) ? 0.14 : 0.05;
}

function Details({ type, width, depth }: Drawn & { type: PieceType }): ReactNode {
  const pillows = PILLOWS.get(type);
  if (pillows !== undefined) {
    return <Pillows width={width} depth={depth} count={pillows} />;
  }
  if (SEATS.has(type)) {
    return <rect x={-width / 2 + 0.16} y={-depth / 2 + 0.24} width={width - 0.32} height={depth - 0.24} rx={0.08} />;
  }
  if (BASINS.has(type)) {
    return <rect x={-width / 2 + 0.08} y={-depth / 2 + 0.08} width={width - 0.16} height={depth - 0.16} rx={0.14} />;
  }
  if (type === "toilet") {
    return <ellipse cy={depth * 0.14} rx={width * 0.38} ry={depth * 0.3} />;
  }
  return type === "stove" && <Rings width={width} depth={depth} />;
}

function CabinetParts({ cabinet: piece }: { cabinet: ShownCabinet }): ReactNode {
  const { cabinet, fillers = [] } = piece;
  const outlines = fillers.map((filler) => fillerOutline({ type: cabinet, size: piece }, filler));
  return (
    <>
      {outlines.length > 0 && <path d={pathAround(outlines)} />}
      <CabinetFront cabinet={piece} />
      {piece.cooktop && <CooktopMark size={piece} />}
      {piece.vanity && <BasinMarks size={piece} vanity={piece.vanity} />}
    </>
  );
}

function CabinetFront({ cabinet: { cabinet, width, depth } }: { cabinet: ShownCabinet }): ReactNode {
  if (isCorner(cabinet)) {
    return <path className="plan-front" d={pathAlong(cornerFront(cabinet, width))} />;
  }
  return <line x1={-width / 2} x2={width / 2} y1={depth / 2 - FRONT_LINE} y2={depth / 2 - FRONT_LINE} />;
}

function Pillows({ width, depth, count }: Drawn & { count: number }): ReactNode {
  const each = (width - 0.12) / count;
  const starts = Array.from({ length: count }, (_, index) => -width / 2 + 0.06 + each * index);
  return (
    <>
      {starts.map((start) => (
        <rect key={start} x={start + 0.05} y={-depth / 2 + 0.16} width={each - 0.1} height={0.34} rx={0.08} />
      ))}
      <line x1={-width / 2} x2={width / 2} y1={-depth / 2 + 0.66} y2={-depth / 2 + 0.66} />
    </>
  );
}

function Table({ width, depth, chairs }: Drawn & { chairs: number }): ReactNode {
  const each = width / chairs;
  const starts = Array.from({ length: chairs }, (_, index) => -width / 2 + each * (index + 0.5) - CHAIR / 2);
  return (
    <>
      {starts.flatMap((start) =>
        [-depth / 2, depth / 2 - CHAIR].map((side) => (
          <rect key={`${start},${side}`} x={start} y={side} width={CHAIR} height={CHAIR} rx={0.08} />
        )),
      )}
      <rect x={-width / 2} y={-depth / 2 + 0.28} width={width} height={depth - 0.56} rx={0.06} />
    </>
  );
}

function Rings({ width, depth }: Drawn): ReactNode {
  return [-1, 1].flatMap((across) =>
    [-1, 1].map((down) => (
      <circle key={`${across},${down}`} cx={(across * width) / 4.4} cy={(down * depth) / 4.4} r={0.09} />
    )),
  );
}
