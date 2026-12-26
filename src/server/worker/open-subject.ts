import type { NotNull } from "kysely";

import type { Settings } from "../claude.ts";
import { currentDatabase } from "../current-database.ts";
import { aboutPages, FINDER, floorsKey, PAGE_TILES, toFoundHome } from "../find-floors.ts";
import { prepareImage } from "../image.ts";
import type { PreparedImage } from "../image.ts";
import { PictureGoneError } from "../pictures.ts";
import { aboutPlan, FIRST_LOOK, readingKey, SECOND_LOOK } from "../read-plan.ts";
import type { Look } from "../reading-tables.ts";
import { unpackReply } from "../reply.ts";
import { readFile } from "../storage.ts";
import { hearClaude } from "./ask-claude.ts";
import type { Heard } from "./ask-claude.ts";
import type { Place } from "./room.ts";
import type { TakenQuestion } from "./take-question.ts";

export type Subject = {
  key: string;
  settingsFor: (look: Look) => Settings;
  ask: (look: Look, cancelled: AbortSignal) => Promise<Heard>;
};

export async function openSubject(question: TakenQuestion, place: Place, cancelled: AbortSignal): Promise<Subject> {
  return question.kind === "search" ? openPages(question, place, cancelled) : openFloor(question, place, cancelled);
}

async function openFloor({ id }: TakenQuestion, place: Place, cancelled: AbortSignal): Promise<Subject> {
  const picture = await currentDatabase()
    .selectFrom("reading_tasks")
    .innerJoin("pictures", "pictures.id", "reading_tasks.picture_id")
    .select(["pictures.key", "type", "width", "height"])
    .where("question_id", "=", id)
    .$narrowType<{ type: NotNull; width: NotNull; height: NotNull }>()
    .executeTakeFirst();
  if (!picture) {
    throw new PictureGoneError("Nothing is waiting for this question any more.");
  }
  const { key, ...format } = picture;
  const image = await place.load(async () => ({ ...format, data: await readFile(key, cancelled) }), cancelled);
  return {
    key: readingKey(image),
    settingsFor: settingsForPlan,
    ask: async (look, signal) => hearClaude(aboutPlan(image, settingsForPlan(look)), unpackReply, signal),
  };
}

function settingsForPlan(look: Look): Settings {
  return look === 1 ? FIRST_LOOK : SECOND_LOOK;
}

async function openPages({ id }: TakenQuestion, place: Place, cancelled: AbortSignal): Promise<Subject> {
  const uploads = await currentDatabase()
    .selectFrom("reading_tasks")
    .innerJoin("task_pages", (join) =>
      join
        .onRef("task_pages.user_id", "=", "reading_tasks.user_id")
        .onRef("task_pages.reading_id", "=", "reading_tasks.reading_id")
        .onRef("task_pages.position", "=", "reading_tasks.position"),
    )
    .innerJoin("pictures", "pictures.id", "task_pages.upload_id")
    .select("pictures.key")
    .where("question_id", "=", id)
    .orderBy("page")
    .execute();
  const pages = await Array.fromAsync(uploads, async ({ key }) =>
    place.load(async () => preparePage(key, cancelled), cancelled),
  );
  return {
    key: floorsKey(pages),
    settingsFor: () => FINDER,
    ask: async (_, signal) => hearClaude(aboutPages(pages), (found) => toFoundHome(found, pages), signal),
  };
}

async function preparePage(key: string, cancelled: AbortSignal): Promise<PreparedImage> {
  const file = { bytes: async () => readFile(key, cancelled) };
  return prepareImage(file, { maxTiles: PAGE_TILES, signal: cancelled });
}
