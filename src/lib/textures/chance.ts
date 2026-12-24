export type Chance = () => number;

const STEP = 48_271;
const LIMIT = 2_147_483_647;

export function createChance(seed: number): Chance {
  let state = (seed * STEP) % LIMIT;
  return () => {
    const next = state * STEP;
    state = next - Math.floor(next / LIMIT) * LIMIT;
    return state / LIMIT;
  };
}

export function drawMany(count: number, seed: number): number[] {
  const chance = createChance(seed);
  return Array.from({ length: count }, chance);
}
