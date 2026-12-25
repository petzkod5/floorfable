export function halton(index: number, base: number): number {
  let share = 1;
  let place = 0;
  for (let left = index; left > 0; left = Math.floor(left / base)) {
    share /= base;
    place += share * (left % base);
  }
  return place;
}
