export type Strip = Float64Array<ArrayBuffer>;
export type Rows = (row: number) => Strip;

export function valueAt(strip: Strip, index: number): number {
  return strip[index] ?? 0;
}
