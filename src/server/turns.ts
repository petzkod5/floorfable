type Turns = <Result>(work: () => Promise<Result>) => Promise<Result>;

export function limitTurns(atOnce: number, longestTurnMs: number): Turns {
  const waiting: ((turn: null) => void)[] = [];
  let free = atOnce;

  async function takeTurn(): Promise<void> {
    if (free > 0) {
      free -= 1;
      return;
    }
    const { promise, resolve } = Promise.withResolvers<null>();
    waiting.push(resolve);
    await promise;
  }

  async function passTurnAfter(turn: Promise<null>): Promise<void> {
    await turn;
    const passTurn = waiting.shift();
    if (passTurn) {
      passTurn(null);
    } else {
      free += 1;
    }
  }

  return async (work) => {
    await takeTurn();
    const { promise: turn, resolve: endTurn } = Promise.withResolvers<null>();
    void passTurnAfter(turn);
    const timer = setTimeout(endTurn, longestTurnMs, null);
    try {
      return await work();
    } finally {
      clearTimeout(timer);
      endTurn(null);
    }
  };
}
