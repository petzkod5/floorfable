import type { Texture } from "three";
import {
  dFdx,
  dFdy,
  dot,
  float,
  floor,
  Fn as shader,
  fract,
  mix,
  mod,
  smoothstep,
  texture,
  vec2,
  vec3,
} from "three/tsl";
import type { Node, TextureNode } from "three/webgpu";

import type { Surface } from "../../lib/materials.ts";
import { SHIFT_PER_ROW } from "../../lib/textures/pieces.ts";

type Variety = NonNullable<Surface["variety"]>;
type Spot = Node<"vec2">;
type Spots = { first: Spot; second: Spot; share: Node<"float"> };
type Slopes = { across: Spot; down: Spot };
export type SamplePicture = (picture: TextureNode) => Node<"vec4">;

const PATCH_SIZE = 2.3;
const PATCH_STEPS = 8;

const pickAt = shader(([cell]: [Spot]) => {
  const mixed = fract(vec3(cell.x, cell.y, cell.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar();
  mixed.addAssign(dot(mixed, mixed.yzx.add(33.33)));
  return fract(mixed.xx.add(mixed.yz).mul(mixed.zy));
});

const cloud = shader(([at]: [Spot]) => {
  const cell = floor(at).toVar();
  const share = smoothstep(0, 1, at.sub(cell)).toVar();
  const corner = (x: number, y: number): Node<"float"> => pickAt(cell.add(vec2(x, y))).x;
  return mix(mix(corner(0, 0), corner(1, 0), share.x), mix(corner(0, 1), corner(1, 1), share.x), share.y);
});

export function pictureNode(picture: Texture): TextureNode {
  return texture(picture);
}

export function samplePlain(at: Spot): SamplePicture {
  return (picture) => {
    const sampled = picture.sample(at);
    sampled.updateMatrix = false;
    return sampled;
  };
}

export function sampleVaried(at: Spot, variety: Variety): SamplePicture {
  const spots = variety === "blend" ? blendPatches(at) : dealPieces(at, variety);
  const slopes = { across: dFdx(at).toVar(), down: dFdy(at).toVar() };
  return (picture) => {
    const first = sampleAt(picture, spots.first, slopes);
    return variety === "blend" ? mix(first, sampleAt(picture, spots.second, slopes), spots.share) : first;
  };
}

function sampleAt(picture: TextureNode, spot: Spot, { across, down }: Slopes): Node<"vec4"> {
  return picture.sample(spot).grad(across, down);
}

function blendPatches(at: Spot): Spots {
  const patch = cloud(at.mul(PATCH_SIZE)).mul(PATCH_STEPS).toVar();
  const patchSpot = (index: Node<"float">): Spot => at.add(pickAt(vec2(index, 3)));
  return {
    first: patchSpot(floor(patch)).toVar(),
    second: patchSpot(floor(patch).add(1)).toVar(),
    share: smoothstep(0.2, 0.8, fract(patch)).toVar(),
  };
}

function dealPieces(at: Spot, { columns, rows, staggered }: Exclude<Variety, "blend">): Spots {
  const pieces = vec2(columns, rows);
  const row = floor(at.y.mul(rows));
  const start = staggered ? at.add(vec2(pickAt(vec2(row, 7)).x, 0)).toVar() : at;
  const cell = floor(start.mul(pieces)).toVar();
  const other = floor(pickAt(cell).mul(pieces)).toVar();
  const shift = staggered ? mod(cell.y.add(other.y), rows).mul(SHIFT_PER_ROW) : float(0);
  const spot = start.add(other.div(pieces)).add(vec2(shift, 0)).toVar();
  return { first: spot, second: spot, share: float(0) };
}
