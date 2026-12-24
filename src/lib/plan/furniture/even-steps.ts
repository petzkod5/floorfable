const SPACING = 0.1;
const SHORTEST = 0.001;

export function evenSteps(from: number, to: number): number[] {
  if (to < from) {
    return [];
  }
  if (to - from < SHORTEST) {
    return [from];
  }
  const count = Math.max(1, Math.ceil((to - from) / SPACING / 2)) * 2;
  const steps: number[] = [];
  for (let index = 0; index <= count; index++) {
    steps.push(from + ((to - from) * index) / count);
  }
  return steps;
}
