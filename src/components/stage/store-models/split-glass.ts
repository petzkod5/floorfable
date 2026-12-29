import { BufferAttribute, BufferGeometry } from "three";

export type Surfaces = { solid: BufferGeometry; glass: BufferGeometry | null };

export function splitGlass(shape: BufferGeometry, solidCorners: number): Surfaces {
  const corners =
    shape.index?.array ?? Uint32Array.from({ length: shape.getAttribute("position").count }, (_, at) => at);
  return solidCorners === corners.length
    ? { solid: shape, glass: null }
    : {
        solid: withCorners(shape, corners.slice(0, solidCorners)),
        glass: withCorners(shape, corners.slice(solidCorners)),
      };
}

function withCorners(shape: BufferGeometry, corners: BufferAttribute["array"]): BufferGeometry {
  const part = new BufferGeometry().setIndex(new BufferAttribute(corners, 1));
  for (const [name, values] of Object.entries(shape.attributes)) {
    part.setAttribute(name, values);
  }
  return part;
}
