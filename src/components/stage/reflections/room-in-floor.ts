import { Matrix4, Texture, Vector2 } from "three";
import { texture, uniform } from "three/tsl";
import type { TextureNode, UniformNode } from "three/webgpu";

export type RoomInFloor = {
  picture: TextureNode;
  size: UniformNode<"vec2", Vector2>;
  toPicture: UniformNode<"mat4", Matrix4>;
  indoors: UniformNode<"float", number>;
  isSeen: UniformNode<"bool", boolean>;
};
export type FloorMirror = { room: RoomInFloor; strongest: number };

export function createRoomInFloor(): RoomInFloor {
  return {
    picture: texture(new Texture()),
    size: uniform(new Vector2(1, 1)),
    toPicture: uniform(new Matrix4()),
    indoors: uniform(0),
    isSeen: uniform(true),
  };
}
