import { addUp } from "../../../lib/design/budget.ts";
import type { Design, DesignOrder } from "../../../lib/design/design.ts";
import { listFurnitureCategories } from "../../catalog/client.ts";
import { aboutBrief } from "./brief.ts";
import { aboutChoice } from "./choice.ts";
import type { Rejected, Round, Settled } from "./choice.ts";
import { DesignStoppedError } from "./design-stopped-error.ts";
import type { Designer } from "./designer.ts";
import { judgeChoice } from "./judge-choice.ts";
import { listMissing } from "./list-missing.ts";
import { openHome } from "./open-home.ts";
import type { DesignHome } from "./open-home.ts";
import { catalogProblem, currencyOf, goShopping } from "./shopping.ts";
import type { Need } from "./shopping.ts";

export type MadeDesign = { design: Design; firstTry: { asked: number; placed: number } };
type Categories = Awaited<ReturnType<typeof listFurnitureCategories>>["categories"];
type Work = { home: DesignHome; needs: Need[]; designer: Designer };

const MOST_REPAIRS = 2;
const LONGEST_SUMMARY = 600;

export async function makeDesign(order: DesignOrder, designer: Designer): Promise<MadeDesign> {
  const home = openHome(order);
  if (home.rooms.length === 0) {
    throw new DesignStoppedError("nothing-suitable");
  }
  const categories = await findCategories();
  const { summary, needs } = await plan(home, categories, designer);
  const work = { home, needs, designer };
  const { pieces: chosen } = await designer.ask("arranging", aboutChoice(home, needs, null, designer.settings));
  const first = judgeChoice(home, needs, [], chosen);
  const last = await repair(work, first, MOST_REPAIRS);
  if (last.standing.length === 0) {
    throw new DesignStoppedError("nothing-fits");
  }
  const firstTry = { asked: first.standing.length + first.rejected.length, placed: first.standing.length };
  return { design: { ...toDesign(work, last), summary }, firstTry };
}

async function findCategories(): Promise<Categories> {
  try {
    const { categories } = await listFurnitureCategories();
    return categories.filter(({ count }) => count > 0);
  } catch (error) {
    throw catalogProblem(error);
  }
}

async function plan(
  home: DesignHome,
  categories: Categories,
  designer: Designer,
): Promise<{ summary: string; needs: Need[] }> {
  const brief = await designer.ask("planning", aboutBrief(home, categories, designer.settings));
  await designer.note("searching");
  const needs = await goShopping(home, brief, new Map(categories.map(({ slug, label }) => [slug, label])));
  if (needs.every(({ offers }) => offers.length === 0)) {
    const isTooExpensive = needs.some(({ why }) => why === "too-expensive");
    throw new DesignStoppedError(isTooExpensive ? "budget-too-small" : "nothing-suitable");
  }
  return { needs, summary: brief.summary.slice(0, LONGEST_SUMMARY) };
}

async function repair(work: Work, round: Round, repairsLeft: number): Promise<Settled> {
  const settled = { standing: round.standing, everRejected: round.rejected };
  if (round.rejected.length === 0 || repairsLeft === 0) {
    return settled;
  }
  const { home, needs, designer } = work;
  try {
    const { pieces } = await designer.ask("correcting", aboutChoice(home, needs, round, designer.settings));
    const later = await repair(work, judgeChoice(home, needs, round.standing, pieces), repairsLeft - 1);
    return { ...later, everRejected: [...later.everRejected, ...withoutRetried(round.rejected, later.everRejected)] };
  } catch (error) {
    if (error instanceof DesignStoppedError && !error.endsEverything && round.standing.length > 0) {
      return settled;
    }
    throw error;
  }
}

function withoutRetried(rejected: Rejected[], later: Rejected[]): Rejected[] {
  return rejected.filter((one, index) => countAlike(rejected.slice(0, index + 1), one) > countAlike(later, one));
}

function countAlike(pieces: Rejected[], { room, offer }: Rejected): number {
  return pieces.filter((one) => one.room === room && one.offer === offer).length;
}

function toDesign({ home, needs }: Work, round: Settled): Omit<Design, "summary"> {
  const { room, startOver, taste } = home.order;
  const pieces = round.standing.map(({ piece }) => piece);
  const missing = listMissing(needs, round);
  return { room, startOver, taste, pieces, missing, total: addUp(pieces), currency: currencyOf(home) };
}
