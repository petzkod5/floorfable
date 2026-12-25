import type { Texture } from "three";
import { uniform } from "three/tsl";
import type { TextureNode, UniformNode } from "three/webgpu";

import { RELIEF_NAMES, RELIEFS } from "../../../lib/reliefs.ts";
import type { ReliefName } from "../../../lib/reliefs.ts";
import type { ReliefPictures } from "../../../lib/textures/paint-relief.ts";
import { pictureNode } from "../surface-shader.ts";
import { createDot, createReliefTextures } from "../surface-textures.ts";

export type ReliefLayer = {
  normal: TextureNode;
  roughness: TextureNode;
  averageRoughness: UniformNode<"float", number>;
};
export type PaintRelief = (name: ReliefName) => Promise<ReliefPictures>;

export class FurnitureRelief {
  readonly layers: Record<ReliefName, ReliefLayer>;
  private readonly textures = new Set<Texture>();
  private isGone = false;

  constructor() {
    const flat = this.keep(createDot(128, 128, 255));
    const even = this.keep(createDot(0, 255, 0));
    const layer = (): ReliefLayer => ({
      normal: pictureNode(flat),
      roughness: pictureNode(even),
      averageRoughness: uniform(1),
    });
    this.layers = { wood: layer(), cloth: layer() };
  }

  async paint(paintRelief: PaintRelief, onArrival: () => void): Promise<void> {
    await Promise.all(
      RELIEF_NAMES.map(async (name) => {
        const pictures = await paintOrStaySmooth(paintRelief, name);
        if (pictures && !this.isGone) {
          this.show(name, pictures);
          onArrival();
        }
      }),
    );
  }

  dispose(): void {
    this.isGone = true;
    for (const texture of this.textures) {
      texture.dispose();
    }
  }

  private show(name: ReliefName, pictures: ReliefPictures): void {
    const { normal, roughness, averageRoughness } = createReliefTextures(pictures, RELIEFS[name].meters);
    const layer = this.layers[name];
    layer.normal.value = this.keep(normal);
    layer.roughness.value = this.keep(roughness);
    layer.averageRoughness.value = averageRoughness;
  }

  private keep(texture: Texture): Texture {
    this.textures.add(texture);
    return texture;
  }
}

async function paintOrStaySmooth(paintRelief: PaintRelief, name: ReliefName): Promise<ReliefPictures | null> {
  try {
    return await paintRelief(name);
  } catch (error) {
    console.warn(`Furniture made of ${name} stays smooth, because its texture couldn't be painted.`, error);
    return null;
  }
}
