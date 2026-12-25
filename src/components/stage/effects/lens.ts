import { MathUtils, Vector2 } from "three";
import type { PerspectiveCamera } from "three";
import { float, floor, ivec2, screenCoordinate, uniform, vec3 } from "three/tsl";
import type { Node, TextureNode, UniformNode } from "three/webgpu";

export type Lens = {
  depth: TextureNode;
  size: UniformNode<"vec2", Vector2>;
  view: UniformNode<"vec2", Vector2>;
  range: UniformNode<"vec2", Vector2>;
};
export type Pixel = Node<"vec2">;
export type Place = Node<"vec3">;

export function createLens(depth: TextureNode): Lens {
  return { depth, size: uniform(new Vector2()), view: uniform(new Vector2()), range: uniform(new Vector2()) };
}

export function aimLens({ view, range }: Lens, { fov, aspect, near, far }: PerspectiveCamera): void {
  const { width, height } = halfViewOf({ fov, aspect });
  view.value.set(width, height);
  range.value.set(near, far);
}

export function halfViewOf({ fov, aspect }: Pick<PerspectiveCamera, "fov" | "aspect">): {
  width: number;
  height: number;
} {
  const height = Math.tan(MathUtils.degToRad(fov) / 2);
  return { width: height * aspect, height };
}

export function thisPixel(): Pixel {
  return floor(screenCoordinate.xy);
}

export function lastOf({ size }: Lens): Pixel {
  return size.sub(1);
}

export function load(picture: TextureNode, pixel: Pixel): Node<"vec4"> {
  const loaded = picture.load(ivec2(pixel));
  loaded.updateMatrix = false;
  return loaded;
}

export function aheadOf({ range }: Lens, depth: Node<"float">): Node<"float"> {
  return float(range.x.mul(range.y)).div(range.y.sub(depth.mul(range.y.sub(range.x))));
}

export function placeAt({ size, view }: Lens, pixel: Pixel, ahead: Node<"float">): Place {
  const across = pixel.add(0.5).div(size).mul(2).sub(1).mul(view);
  return vec3(across.x, across.y.negate(), -1).mul(ahead);
}
