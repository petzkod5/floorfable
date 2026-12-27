import { existsSync } from "node:fs";
import { cp, readFile } from "node:fs/promises";
import path from "node:path";
import { argv } from "node:process";

import { z } from "zod";

import { itemAt } from "../src/lib/item-at.ts";

const NEEDED = ["@anthropic-ai/sdk", "@aws-sdk/client-s3", "age-encryption", "kysely", "pg", "sharp", "zod"];
const ONLY_FOR_DEVELOPERS = /\.(?:map|d\.[cm]?ts)$/u;
const names = z.record(z.string(), z.string()).default({});
const lockfileSchema = z.object({
  packages: z.record(z.string(), z.object({ dependencies: names, optionalDependencies: names })),
});

const destination = itemAt(argv, 2);
const { packages } = lockfileSchema.parse(JSON.parse(await readFile("package-lock.json", "utf8")));
const folders = new Set<string>();
for (const name of NEEDED) {
  collect(name, "");
}
const wholeFolders = [...folders].filter((folder) => !isInsideAnother(folder));
await Promise.all(
  wholeFolders.map(async (folder) =>
    cp(folder, path.join(destination, folder), {
      recursive: true,
      filter: (file) => !ONLY_FOR_DEVELOPERS.test(file),
    }),
  ),
);
console.info(`Copied ${folders.size} packages for the worker to ${destination}.`);

function collect(name: string, neededBy: string): void {
  const folder = findFolder(name, neededBy);
  if (folder === null || folders.has(folder)) {
    return;
  }
  folders.add(folder);
  const { dependencies = {}, optionalDependencies = {} } = packages[folder] ?? {};
  for (const next of Object.keys({ ...dependencies, ...optionalDependencies })) {
    collect(next, folder);
  }
}

function isInsideAnother(folder: string): boolean {
  return [...folders].some((other) => folder.startsWith(`${other}/`));
}

function findFolder(name: string, neededBy: string): string | null {
  const folder = path.join(neededBy, "node_modules", name);
  if (folder in packages) {
    return existsSync(folder) ? folder : null;
  }
  return neededBy === "" ? null : findFolder(name, neededBy.replace(/\/?node_modules\/(?:@[^/]+\/)?[^/]+$/u, ""));
}
