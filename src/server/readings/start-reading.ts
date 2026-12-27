import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { MAX_UNFINISHED } from "../../lib/readings.ts";
import type { NewHome, NewReading, NewSearch } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import { hasRoomToRead } from "../fables.ts";
import type { SignedInUser } from "../people.ts";
import { findPrepared, findUpload, markUsed, PictureGoneError } from "../pictures.ts";
import type { UsageEvent } from "../usage/events.ts";
import { areReadingsPaused } from "./are-readings-paused.ts";
import { endEarly } from "./cancel-reading.ts";
import { changeOwnReadings } from "./change-readings.ts";
import type { TaskLog } from "./task-log.ts";

type Start = "started" | "known" | "ended" | "full" | "too-many" | "no-picture" | "signed-out" | typeof BUSY;
type TaskPicture = { upload_id: string } | { picture_id: string };

export async function startReading(user: SignedInUser, reading: NewReading): Promise<Start> {
  try {
    return await changeOwnReadings(user, async (log) => start(user, reading, log));
  } catch (error) {
    if (error instanceof PictureGoneError) {
      return "no-picture";
    }
    throw error;
  }
}

async function start(user: SignedInUser, reading: NewReading, log: TaskLog): Promise<Start> {
  const known = await currentDatabase()
    .selectFrom("readings")
    .select("ended_at")
    .where("user_id", "=", user.id)
    .where("id", "=", reading.id)
    .executeTakeFirst();
  if (known) {
    return known.ended_at === null ? "known" : "ended";
  }
  if (!(await hasRoomToRead(user.id, reading.kind === "home" ? reading.fable : null))) {
    return "full";
  }
  if ((await countUnfinished(user.id, reading.kind)) >= MAX_UNFINISHED) {
    if (reading.kind === "home" || !(await areReadingsPaused())) {
      return "too-many";
    }
    await endOldestWaitingSearch(user.id, log);
  }
  await (reading.kind === "search" ? addSearch(user, reading) : addHome(user, reading));
  log.events.push(describeStart(user.id, reading));
  return "started";
}

export async function countUnfinished(
  userId: string,
  kind: NewReading["kind"],
  except: string | null = null,
): Promise<number> {
  const { rows } = await sql<{ count: number }>`
    SELECT count(DISTINCT reading_id) AS count FROM reading_tasks
    WHERE user_id = ${userId} AND state IN ('waiting', 'preparing', 'prepared')
      AND (kind = 'search') = ${kind === "search"} AND reading_id IS DISTINCT FROM ${except}::uuid
  `.execute(currentDatabase());
  return rows[0]?.count ?? 0;
}

async function endOldestWaitingSearch(userId: string, log: TaskLog): Promise<void> {
  const { rows } = await sql<{ id: string }>`
    SELECT reading.id FROM readings AS reading
    JOIN reading_tasks AS task ON task.user_id = reading.user_id AND task.reading_id = reading.id
    JOIN questions AS question ON question.id = task.question_id
    WHERE reading.user_id = ${userId} AND question.kind = 'search' AND question.state = 'waiting'
    ORDER BY reading.asked_at, reading.id
    LIMIT 1
  `.execute(currentDatabase());
  await Promise.all(rows.map(async ({ id }) => endEarly({ userId, id }, log)));
}

function describeStart(userId: string, reading: NewReading): UsageEvent {
  const { id, kind } = reading;
  const event = { name: "reading-started" as const, at: new Date(), userId };
  return kind === "search"
    ? { ...event, fableId: null, details: { reading: id, kind, pages: reading.pages.length } }
    : {
        ...event,
        fableId: reading.fable,
        details: { reading: id, kind: reading.again ? "again" : "home", floors: reading.floors.length },
      };
}

async function addSearch(user: SignedInUser, { id, kind, pages }: NewSearch): Promise<void> {
  const database = currentDatabase();
  const task = { user_id: user.id, reading_id: id, position: 0 };
  const questionId = randomUUID();
  await Promise.all(pages.map(async (page) => requireUpload(user, page)));
  await database.insertInto("readings").values({ user_id: user.id, id, kind }).execute();
  await database.insertInto("questions").values({ id: questionId, user_id: user.id, kind }).execute();
  await database
    .insertInto("reading_tasks")
    .values({ ...task, kind, session_id: user.sessionId, question_id: questionId })
    .execute();
  await database
    .insertInto("task_pages")
    .values(pages.map((page, index) => ({ ...task, page: index, upload_id: page })))
    .execute();
}

async function addHome(user: SignedInUser, reading: NewHome): Promise<void> {
  const { id, kind, title, roof, fable, again, floors } = reading;
  const database = currentDatabase();
  const pictures = await Promise.all(floors.map(async ({ picture }) => findPicture(user, picture)));
  await database
    .insertInto("readings")
    .values({ user_id: user.id, id, kind, title, roof: roof && JSON.stringify(roof), fable_id: fable })
    .execute();
  await database
    .insertInto("reading_tasks")
    .values(
      floors.map(({ name, storey }, position) => ({
        user_id: user.id,
        reading_id: id,
        position,
        kind: again ? ("again" as const) : ("floor" as const),
        name,
        storey,
        session_id: user.sessionId,
        upload_id: null,
        picture_id: null,
        ...pictures[position],
      })),
    )
    .execute();
  await markUsed(
    user.id,
    pictures.flatMap((picture) => ("picture_id" in picture ? [picture.picture_id] : [])),
  );
}

async function findPicture(user: SignedInUser, id: string): Promise<TaskPicture> {
  const prepared = await findPrepared(user.id, id);
  return prepared ? { picture_id: prepared.id } : { upload_id: await requireUpload(user, id) };
}

async function requireUpload({ id: userId }: SignedInUser, id: string): Promise<string> {
  const upload = await findUpload(userId, id);
  if (!upload) {
    throw new PictureGoneError("A reading names a picture that isn't there.");
  }
  return upload.id;
}
