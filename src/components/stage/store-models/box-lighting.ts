import { clamp, normalGeometry, positionGeometry, select, vec3, vec4 } from "three/tsl";
import type { Node } from "three/webgpu";

import { lightAt } from "../indoor-light/measured-lighting.ts";
import { RoomSheen } from "../room-sheen.ts";
import { sizeHere, spotsHere } from "./piece-uniforms.ts";

const NEARER_SIDE = 0.01;
const LOST_UNDERNEATH = 0.5;

export class BoxLighting extends RoomSheen {
  protected override readonly lightOn = lightOnBox;
}

function lightOnBox(): Node<"vec4"> {
  const fromMiddle = positionGeometry.div(sizeHere).toVar();
  const { x: right, y: upward, z: forward } = clamp(fromMiddle.add(vec3(0.5, 0, 0.5)), 0, 1).toVar();
  const normal = normalGeometry.normalize().toVar();
  const toward = normal.add(fromMiddle.mul(NEARER_SIDE)).toVar();
  const share = normal.mul(normal).toVar();
  const below = select(normal.y.lessThan(0), share.y, 0).toVar();
  const light = lightOnSide(spotsHere.x.mul(vec4(1, forward, upward, 0)), toward.x)
    .mul(share.x.add(below.div(2)))
    .add(lightOnSide(spotsHere.z.mul(vec4(1, right, upward, 0)), toward.z).mul(share.z.add(below.div(2))))
    .add(lightOnSide(spotsHere.y.mul(vec4(1, right, forward, 0)), normal.y).mul(share.y.sub(below)))
    .toVar();
  return vec4(light.rgb.mul(below.mul(LOST_UNDERNEATH).oneMinus()), light.a);
}

function lightOnSide(spots: Node<"vec4">, toward: Node<"float">): Node<"vec4"> {
  return lightAt(select(toward.greaterThanEqual(0), spots.xy, spots.zw));
}
