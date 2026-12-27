import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";

import { z } from "zod";

import { FINDER } from "../../src/server/find-floors.ts";
import { SECOND_LOOK } from "../../src/server/read-plan.ts";
import { toEventStream } from "../../src/test/claude-stream.ts";
import { doubtfulRoom, oneRoom } from "../../src/test/one-room.ts";

export type Manner = { answerAfterMs: number; doubtsOneIn: number };
type Tally = { calls: number; repeated: number; mostAtOnce: number };
export type ImitatedClaude = { answer: (body: string) => Promise<string>; tally: () => Tally };

const questionSchema = z.object({ model: z.string() });
const oneFloor = {
  floors: [{ name: "Main level", storey: 0, page: 1, box: [100, 100, 900, 800] }],
  roof: { shape: "unknown", seen_from_front: "unknown", small_gable_rise: 0, rise: 0 },
};

export function imitateClaude({ answerAfterMs, doubtsOneIn }: Manner): ImitatedClaude {
  const asked = new Set<string>();
  const tally = { calls: 0, repeated: 0, mostAtOnce: 0 };
  let underWay = 0;
  return {
    tally: () => tally,
    answer: async (body) => {
      const question = createHash("sha256").update(body).digest();
      const name = question.toString("hex");
      underWay += 1;
      tally.calls += 1;
      tally.repeated += asked.has(name) ? 1 : 0;
      tally.mostAtOnce = Math.max(tally.mostAtOnce, underWay);
      asked.add(name);
      await pause(answerAfterMs);
      underWay -= 1;
      const isInDoubt = question.readUInt32BE() % doubtsOneIn === 0;
      return toEventStream({ text: JSON.stringify(chooseAnswer(body, isInDoubt)) });
    },
  };
}

function chooseAnswer(body: string, isInDoubt: boolean): object {
  const { model } = questionSchema.parse(JSON.parse(body));
  if (model === FINDER.model) {
    return oneFloor;
  }
  return isInDoubt && model !== SECOND_LOOK.model ? doubtfulRoom : oneRoom;
}
