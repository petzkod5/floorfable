import type { TakenFloor } from "../../../lib/fable.ts";
import type { WaitingFloor, WaitingHome } from "../../../lib/readings.ts";
import { describeNews, NOT_ANSWERING } from "./describe-news.ts";

type ExplainedFloor = WaitingFloor & { why: string | null };
export type ExplainedHome = Omit<WaitingHome, "tasks"> & { tasks: ExplainedFloor[] };
export type Card = {
  home: ExplainedHome;
  ready: ExplainedFloor[];
  failed: ExplainedFloor[];
  underWay: ExplainedFloor[];
};
type Known = { held: TakenFloor[]; followed: string | undefined };

const listFormat = new Intl.ListFormat("en");

export function cardsOf(homes: ExplainedHome[], { held, followed }: Known): Card[] {
  const taken = new Set(held.map((task) => nameTask(task)));
  return homes
    .filter(({ id }) => id !== followed)
    .map((home) => {
      const left = home.tasks.filter(
        ({ position, isInFable }) => !isInFable && !taken.has(nameTask({ reading: home.id, position })),
      );
      return {
        home,
        ready: left.filter(({ state }) => state === "done"),
        failed: left.filter(({ state }) => state === "failed"),
        underWay: left.filter(({ state }) => state !== "done" && state !== "failed"),
      };
    })
    .filter(({ ready, failed, underWay }) => ready.length + failed.length + underWay.length > 0);
}

export function describeCard({ home, ready, failed, underWay }: Card, isAnswering: boolean): string[] {
  const { tasks } = home;
  const isAllLost = tasks.length > 1 && failed.length === tasks.length;
  return [
    ...(underWay.length > 0 ? [describeUnderWay(home, underWay, isAnswering)] : []),
    ...(ready.length > 0 ? [`${nameFloors(ready)} ${ready.length === 1 ? "is" : "are"} ready.`] : []),
    ...(isAllLost ? [`None of the ${tasks.length} floors could be read.`] : []),
    ...[...Map.groupBy(failed, (floor) => explain(floor))].map(
      ([why, floors]) => `${nameFloors(floors)} couldn't be read. ${why}`,
    ),
  ];
}

export function nameFloors(floors: Pick<WaitingFloor, "name">[]): string {
  return listFormat.format(floors.map(({ name }) => name));
}

function describeUnderWay(home: WaitingHome, underWay: WaitingFloor[], isAnswering: boolean): string {
  return isAnswering ? (describeNews(home) ?? `Reading ${nameFloors(underWay)}.`) : NOT_ANSWERING;
}

function explain({ why, problem, canTryAgain }: ExplainedFloor): string {
  return canTryAgain || problem === "unreadable-picture"
    ? (why ?? "")
    : "Its picture isn't kept any more. Upload the file again and pick that floor.";
}

function nameTask({ reading, position }: TakenFloor): string {
  return `${reading} ${position}`;
}
