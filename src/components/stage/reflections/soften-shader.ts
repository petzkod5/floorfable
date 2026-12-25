import type { Matrix4 } from "three";
import { float, Fn as shader, max, select, uv, vec2, vec4 } from "three/tsl";
import type { Node, TextureNode, UniformNode } from "three/webgpu";

import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";
import { isSkyDepth } from "../sky/sky-depth.ts";
import type { RoomInFloor } from "./room-in-floor.ts";

type Room = {
  color: TextureNode;
  depth: TextureNode;
  fromPicture: UniformNode<"mat4", Matrix4>;
  eyeHeight: UniformNode<"float", number>;
  mirror: RoomInFloor;
};

const ALMOST_CEILING = WALL_HEIGHT - 0.01;
const SKY_BOOST = 2.2;
const SKY_HEIGHT = 1.5;
const CORNERS = [-1, 1].flatMap((x) => [-1, 1].map((y) => ({ x, y })));

export function softenRoom({ color, depth, fromPicture, eyeHeight, mirror }: Room): Node<"vec4"> {
  const roomAt = shader(([at]: [Node<"vec2">]) => {
    const far = depth.sample(at).r.toVar();
    const place = fromPicture.mul(vec4(at, far, 1)).toVar();
    const height = max(place.y.div(place.w), 0).toVar();
    const isSky = isSkyDepth(far);
    const shown = select(isSky.or(height.greaterThan(ALMOST_CEILING)), mirror.indoors, float(1));
    const light = color
      .sample(at)
      .rgb.mul(select(isSky, float(SKY_BOOST), float(1)))
      .mul(shown);
    const reach = select(isSky, float(SKY_HEIGHT), height).toVar();
    return vec4(light, reach.div(eyeHeight.add(reach)));
  });

  return shader(() => {
    const near = vec2(0.6).div(mirror.size);
    const sum = vec4(0).toVar();
    const total = float(0).toVar();
    for (const { x, y } of CORNERS) {
      const room = roomAt(uv().add(near.mul(vec2(x, y)))).toVar();
      const share = float(1).div(room.a.add(0.02)).toVar();
      sum.addAssign(room.mul(share));
      total.addAssign(share);
    }
    return sum.div(total);
  })();
}
