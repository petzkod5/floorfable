import { useCallback, useRef, useState } from "react";

import type { WaitingFloor, WaitingHome } from "../../../lib/readings.ts";
import { AppError } from "../../app-error.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { NOT_ANSWERING } from "./describe-news.ts";
import { explainProblem } from "./open-floor.ts";
import { WORDS } from "./reading-error.ts";
import { requestWaitingHomes } from "./readings-api.ts";
import type { Asker } from "./readings-api.ts";
import type { ExplainedHome } from "./waiting-cards.ts";

type Look = { homes: ExplainedHome[]; trouble: string | null; looks: number };
export type WaitingHomes = Look & {
  refresh: () => Promise<boolean>;
  drop: (id: string | undefined) => void;
};
type Reasons = Map<string, string>;

const NOTHING_YET: Look = { homes: [], trouble: null, looks: 0 };
const NEVER = new AbortController().signal;

export function useWaitingHomes(ownerId: string): WaitingHomes {
  const [look, setLook] = useState(NOTHING_YET);
  const [dropped, setDropped] = useState<ReadonlySet<string>>(new Set());
  const reasons = useRef<Reasons>(new Map());
  const turns = useRef({ asked: 0, shown: 0 });

  const refresh = useCallback(async (): Promise<boolean> => {
    turns.current.asked += 1;
    const turn = turns.current.asked;
    const homes = await loadHomes({ ownerId, signal: NEVER }, reasons.current);
    const isNews = !(homes instanceof Error) && turn > turns.current.shown;
    if (isNews) {
      turns.current.shown = turn;
    }
    setLook((now) => ({
      homes: isNews ? homes : now.homes,
      trouble: homes instanceof Error ? explainTrouble(homes) : null,
      looks: now.looks + 1,
    }));
    return !(homes instanceof Error);
  }, [ownerId]);

  return {
    ...look,
    homes: look.homes.filter(({ id }) => !dropped.has(id)),
    refresh,
    drop: (id) => {
      if (id !== undefined) {
        setDropped((now) => new Set([...now, id]));
      }
    },
  };
}

function explainTrouble(error: Error): string {
  return error instanceof SignedOutError ? error.message : NOT_ANSWERING;
}

async function loadHomes(asker: Asker, reasons: Reasons): Promise<ExplainedHome[] | Error> {
  try {
    const homes = await requestWaitingHomes(asker);
    return await Promise.all(homes.map(async (home) => explainHome(home, asker, reasons)));
  } catch (error) {
    if (!(error instanceof AppError)) {
      console.error(error);
    }
    return error instanceof Error ? error : new Error("The waiting homes couldn't be loaded.", { cause: error });
  }
}

async function explainHome(home: WaitingHome, asker: Asker, reasons: Reasons): Promise<ExplainedHome> {
  const explained = home.tasks.map(async (floor) => ({ ...floor, why: await explainFloor(home, floor, asker) }));

  async function explainFloor({ id }: WaitingHome, floor: WaitingFloor, from: Asker): Promise<string | null> {
    const { position, tryNumber, problem } = floor;
    if (problem === null) {
      return null;
    }
    const key = [id, position, tryNumber].join(" ");
    const why = reasons.get(key) ?? (await explainOr(problem, { reading: id, position }, from));
    reasons.set(key, why);
    return why;
  }

  return { ...home, tasks: await Promise.all(explained) };
}

async function explainOr(...[problem, task, asker]: Parameters<typeof explainProblem>): Promise<string> {
  try {
    return await explainProblem(problem, task, asker);
  } catch {
    return WORDS[problem];
  }
}
