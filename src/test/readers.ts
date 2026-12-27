import { beforeAll, beforeEach } from "vitest";

import { newUser, tempAccounts } from "./accounts.ts";
import { fakeClaude } from "./fake-claude.ts";
import { fakeStorage } from "./fake-storage.ts";
import { oneRoom } from "./one-room.ts";
import type { Visitor } from "./people.ts";
import { forgetReadings } from "./readings.ts";

type Readers = {
  claude: ReturnType<typeof fakeClaude>;
  storage: ReturnType<typeof fakeStorage>;
  me: Visitor;
  other: Visitor;
};

export const MY_EMAIL = "reader@example.com";
export const OTHER_EMAIL = "other@example.com";

export function tempReaders(): Readers {
  const readers = { claude: fakeClaude(), storage: fakeStorage(), me: { cookie: "" }, other: { cookie: "" } };
  tempAccounts();

  beforeAll(async () => {
    Object.assign(readers.me, await newUser(MY_EMAIL));
    Object.assign(readers.other, await newUser(OTHER_EMAIL));
  });

  beforeEach(async () => {
    await forgetReadings();
    readers.claude.reply = { text: JSON.stringify(oneRoom) };
    Object.assign(readers.storage, { problem: null, whileStored: null, whileOpened: null });
  });

  return readers;
}
