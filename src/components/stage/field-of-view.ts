export const WALKING_FOV = 70;

export function widthOfView(aspect: number): number {
  return 2 * Math.atan(Math.tan((WALKING_FOV * Math.PI) / 360) * aspect);
}
