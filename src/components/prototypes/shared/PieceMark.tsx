import type { ReactNode } from "react";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";

import styles from "./plan-drawing.module.css";

type Drawn = { width: number; depth: number };

const ROUND = new Set<ShownPiece["type"]>(["plant", "floor-lamp"]);
const SOFT = new Set<ShownPiece["type"]>(["sofa", "armchair"]);
const TABLES = new Map<ShownPiece["type"], number>([
  ["table-for-six", 3],
  ["table-for-four", 2],
  ["table-for-two", 1],
]);
const BASINS = new Set<ShownPiece["type"]>(["bathtub", "sink", "washbasin", "shower"]);
const PILLOWS = new Map<ShownPiece["type"], number>([
  ["double-bed", 2],
  ["single-bed", 1],
]);

export function PieceMark({ piece }: { piece: ShownPiece }): ReactNode {
  const { type, at, angle, width, depth } = piece;
  return (
    <g
      className={styles["piece"]}
      data-type={type}
      transform={`translate(${at.x} ${at.z}) rotate(${(-angle * 180) / Math.PI})`}
    >
      <Outline type={type} width={width} depth={depth} />
    </g>
  );
}

function Outline({ type, width, depth }: Drawn & Pick<ShownPiece, "type">): ReactNode {
  const pillows = PILLOWS.get(type);
  const chairs = TABLES.get(type);
  if (ROUND.has(type)) {
    return <circle r={width / 2} />;
  }
  if (chairs !== undefined) {
    return <Table width={width} depth={depth} chairs={chairs} />;
  }
  return (
    <>
      <rect x={-width / 2} y={-depth / 2} width={width} height={depth} rx={SOFT.has(type) ? 0.14 : 0.05} />
      {pillows !== undefined && <Pillows width={width} depth={depth} count={pillows} />}
      {SOFT.has(type) && (
        <rect x={-width / 2 + 0.16} y={-depth / 2 + 0.24} width={width - 0.32} height={depth - 0.24} rx={0.08} />
      )}
      {BASINS.has(type) && (
        <rect x={-width / 2 + 0.08} y={-depth / 2 + 0.08} width={width - 0.16} height={depth - 0.16} rx={0.14} />
      )}
      {type === "stove" && <Rings width={width} depth={depth} />}
      {type === "toilet" && <ellipse cy={depth * 0.14} rx={width * 0.38} ry={depth * 0.3} />}
    </>
  );
}

function Pillows({ width, depth, count }: Drawn & { count: number }): ReactNode {
  const each = (width - 0.12) / count;
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <rect
          key={index}
          x={-width / 2 + 0.06 + each * index + 0.05}
          y={-depth / 2 + 0.16}
          width={each - 0.1}
          height={0.34}
          rx={0.08}
        />
      ))}
      <line x1={-width / 2} x2={width / 2} y1={-depth / 2 + 0.66} y2={-depth / 2 + 0.66} />
    </>
  );
}

function Table({ width, depth, chairs }: Drawn & { chairs: number }): ReactNode {
  const seat = 0.4;
  const each = width / chairs;
  const spots = Array.from({ length: chairs }, (_, index) => -width / 2 + each * (index + 0.5));
  return (
    <>
      {spots.flatMap((x) =>
        [-1, 1].map((side) => (
          <rect
            key={`${x},${side}`}
            x={x - seat / 2}
            y={side * (depth / 2 - seat / 2) - seat / 2}
            width={seat}
            height={seat}
            rx={0.08}
          />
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
