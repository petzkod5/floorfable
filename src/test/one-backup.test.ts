import { Socket } from "node:net";

import { describe, expect, it, vi } from "vitest";

import { closeDatabases } from "../server/current-database.ts";
import { requireSetting } from "../server/env.ts";
import { backUpNow, saveHome, tempBackups } from "./backups.ts";
import { tempReaders } from "./readers.ts";

const { storage, me } = tempReaders();
const temp = tempBackups(storage);

function silence(connections: Set<unknown>): void {
  const port = Number(new URL(requireSetting("DATABASE_URL")).port);
  for (const socket of connections) {
    if (socket instanceof Socket && socket.remotePort === port && (socket.timeout ?? 0) > 0) {
      socket.emit("timeout");
    }
  }
}

describe("a backup", () => {
  it("is refused while another one is made, however long that takes, because they'd delete each other's files", async () => {
    await saveHome(me, 310);
    await closeDatabases();
    const { mock } = vi.spyOn(Socket.prototype, "setTimeout");
    const { promise: isUnderWay, resolve: begin } = Promise.withResolvers<null>();
    const { promise: mayGoOn, resolve: goOn } = Promise.withResolvers<null>();
    storage.whileStored = async () => {
      begin(null);
      await mayGoOn;
    };
    const first = backUpNow(temp.folder);
    await isUnderWay;
    silence(new Set(mock.contexts));

    await expect(backUpNow(temp.folder)).rejects.toThrow("Another backup");

    goOn(null);

    await expect(first).resolves.toBeUndefined();
  });
});
