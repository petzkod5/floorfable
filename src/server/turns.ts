type Work<Result> = () => Promise<Result>;
type Turns = <Result>(work: Work<Result>) => Promise<Result>;

const lastOf = new Map<string, Promise<unknown>>();

export async function takeTurnOf<Result>(person: string, work: Work<Result>): Promise<Result> {
  const before = lastOf.get(person);
  const turn = workAfter(before, work);
  lastOf.set(person, turn);
  try {
    return await turn;
  } finally {
    if (lastOf.get(person) === turn) {
      lastOf.delete(person);
    }
  }
}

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

async function workAfter<Result>(before: Promise<unknown> | undefined, work: Work<Result>): Promise<Result> {
  await Promise.allSettled([before]);
  return work();
}
