import { findContentEdges } from "./content-edges.ts";
import type { Edges } from "./content-edges.ts";
import type { OpenedPicture, Size } from "./open-picture.ts";
import { findUprightTopLeft } from "./turned.ts";
import type { Area } from "./turned.ts";

type Channel = "red" | "green" | "blue";

const CHANNELS: Channel[] = ["red", "green", "blue"];
const SMALLEST_CONTENT = 50;
const SMALLEST_SIDE = 3;

export async function findContent(picture: OpenedPicture, signal?: AbortSignal): Promise<Area> {
  const { width, height } = picture;
  if (Math.min(width, height) < SMALLEST_SIDE) {
    throw new RangeError("That picture is too small to hold a plan.");
  }
  const edges = await findEdges(picture, CHANNELS, signal, null);
  const isSpeck =
    !edges || edges.right - edges.left + 1 < SMALLEST_CONTENT || edges.bottom - edges.top + 1 < SMALLEST_CONTENT;
  return isSpeck ? { left: 0, top: 0, width, height } : addMargin(edges, picture);
}

async function findEdges(
  picture: OpenedPicture,
  [channel, ...others]: Channel[],
  signal: AbortSignal | undefined,
  known: Edges | null,
): Promise<Edges | null> {
  signal?.throwIfAborted();
  if (channel === undefined || (known && isWhole(addMargin(known, picture), picture))) {
    return known;
  }
  const found = await findEdgesOf(channel, picture);
  return findEdges(picture, others, signal, known && found ? join(known, found) : (known ?? found));
}

async function findEdgesOf(channel: Channel, picture: OpenedPicture): Promise<Edges | null> {
  const { source, width, height } = picture;
  const unpacked = source.clone().flatten({ background: "#ffffff" }).extractChannel(channel).raw();
  const { data: shades } = await unpacked.toUint8Array();
  const { x, y } = findUprightTopLeft(picture);
  const edges = await findContentEdges({ shades, width, height, background: shades[y * width + x] ?? 0 });
  giveBack(shades);
  return edges;
}

function giveBack({ buffer }: Uint8Array): void {
  if (buffer instanceof ArrayBuffer) {
    buffer.transfer(0);
  }
}

function join(some: Edges, more: Edges): Edges {
  return {
    left: Math.min(some.left, more.left),
    top: Math.min(some.top, more.top),
    right: Math.max(some.right, more.right),
    bottom: Math.max(some.bottom, more.bottom),
  };
}

function addMargin(edges: Edges, { width, height }: Size): Area {
  const longestEdge = Math.max(edges.right - edges.left, edges.bottom - edges.top) + 1;
  const margin = Math.round(longestEdge * 0.01) + 4;
  const left = Math.max(0, edges.left - margin);
  const top = Math.max(0, edges.top - margin);
  return {
    left,
    top,
    width: Math.min(width, edges.right + 1 + margin) - left,
    height: Math.min(height, edges.bottom + 1 + margin) - top,
  };
}

function isWhole(area: Area, { width, height }: Size): boolean {
  return area.width === width && area.height === height;
}
