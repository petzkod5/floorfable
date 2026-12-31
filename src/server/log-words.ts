const A_SECOND = 1000;

export function inSeconds(milliseconds: number): string {
  return `${(milliseconds / A_SECOND).toFixed(1)} s`;
}

export function inDollars(dollars: number): string {
  return `$${dollars.toFixed(4)}`;
}
