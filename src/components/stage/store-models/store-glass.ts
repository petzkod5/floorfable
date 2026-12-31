import { Mesh } from "three";
import type { BufferGeometry } from "three";
import type { MeshStandardNodeMaterial } from "three/webgpu";

export class StoreGlass extends Mesh<BufferGeometry, MeshStandardNodeMaterial> {}
