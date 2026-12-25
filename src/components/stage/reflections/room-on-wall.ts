import { Matrix4 } from "three";
import type { Texture } from "three";
import { positionView, texture, uniform, vec4 } from "three/tsl";
import type { Node, TextureNode, UniformNode } from "three/webgpu";

export type RoomOnWall = {
  picture: TextureNode;
  toPicture: UniformNode<"mat4", Matrix4>;
  strength: UniformNode<"float", number>;
  darkness: UniformNode<"float", number>;
};

export function createRoomOnWall(picture: Texture): RoomOnWall {
  return {
    picture: texture(picture),
    toPicture: uniform(new Matrix4()),
    strength: uniform(0),
    darkness: uniform(0),
  };
}

export function mirroredLight({ picture, toPicture }: RoomOnWall): Node<"vec3"> {
  const found = toPicture.mul(vec4(positionView, 1)).toVar();
  return picture.sample(found.xy.div(found.w)).rgb;
}
