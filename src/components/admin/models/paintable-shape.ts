import { BufferAttribute, MeshStandardMaterial, Triangle, Vector3 } from "three";
import type { Mesh, Raycaster } from "three";

type Face = { middle: Vector3; normal: Vector3 };

const CORNERS = 3;
const FACES_ALIKE = 0.5;
const MARK_COLOR = "#38a9e0";
const MARK_OPACITY = 0.3;

export class PaintableShape {
  readonly triangles: number;
  private readonly mesh: Mesh;
  private readonly corners: Uint32Array;
  private readonly glass = new MeshStandardMaterial({
    color: MARK_COLOR,
    transparent: true,
    opacity: MARK_OPACITY,
    depthWrite: false,
  });
  private readonly faces: Face[];
  private order: number[];
  private shown: ReadonlySet<number> | null = null;

  constructor(mesh: Mesh, solid: MeshStandardMaterial) {
    const { geometry } = mesh;
    this.mesh = mesh;
    this.corners = Uint32Array.from(geometry.index?.array ?? []);
    this.triangles = this.corners.length / CORNERS;
    this.order = [...Array.from({ length: this.triangles }).keys()];
    this.faces = this.order.map((triangle) => this.faceOf(triangle));
    geometry.setIndex(new BufferAttribute(Uint32Array.from(this.corners), 1));
    mesh.material = [solid, this.glass];
    this.show(new Set());
  }

  show(marked: ReadonlySet<number>): void {
    if (marked === this.shown) {
      return;
    }
    const { geometry } = this.mesh;
    const all = [...this.faces.keys()];
    this.shown = marked;
    this.order = [...all.filter((triangle) => !marked.has(triangle)), ...marked];
    for (const [place, triangle] of this.order.entries()) {
      const start = triangle * CORNERS;
      geometry.index?.set(this.corners.subarray(start, start + CORNERS), place * CORNERS);
    }
    if (geometry.index) {
      geometry.index.needsUpdate = true;
    }
    const solidCorners = (this.triangles - marked.size) * CORNERS;
    geometry.clearGroups();
    geometry.addGroup(0, solidCorners, 0);
    geometry.addGroup(solidCorners, marked.size * CORNERS, 1);
  }

  touchedBy(ray: Raycaster, reach: number): number[] {
    const [hit] = ray.intersectObject(this.mesh, false);
    const touched = this.order[hit?.faceIndex ?? -1];
    const face = touched === undefined ? undefined : this.faces[touched];
    if (!hit || touched === undefined || !face) {
      return [];
    }
    const at = this.mesh.worldToLocal(hit.point.clone());
    const farthest = reach * (this.mesh.geometry.boundingSphere?.radius ?? 0);
    const near = [...this.faces.entries()].filter(
      ([, { middle, normal }]) => middle.distanceTo(at) <= farthest && Math.abs(normal.dot(face.normal)) >= FACES_ALIKE,
    );
    return [touched, ...near.map(([triangle]) => triangle)];
  }

  dispose(): void {
    this.glass.dispose();
  }

  private faceOf(triangle: number): Face {
    const [first = 0, second = 0, third = 0] = this.corners.subarray(triangle * CORNERS);
    const face = new Triangle().setFromAttributeAndIndices(
      this.mesh.geometry.getAttribute("position"),
      first,
      second,
      third,
    );
    return { middle: face.getMidpoint(new Vector3()), normal: face.getNormal(new Vector3()) };
  }
}
