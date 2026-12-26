export type Turn = { left: number; up: number; closer: number };
export type ViewTurns = {
  turn: (by: Turn) => void;
  subscribe: (listener: (by: Turn) => void) => () => void;
};

export const NO_TURN: Turn = { left: 0, up: 0, closer: 0 };
export const RADIANS_PER_STEP = Math.PI / 12;

export function createViewTurns(): ViewTurns {
  const listeners = new Set<(by: Turn) => void>();
  return {
    turn: (by) => {
      for (const listener of listeners) {
        listener(by);
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
