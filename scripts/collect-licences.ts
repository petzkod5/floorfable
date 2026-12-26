import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { z } from "zod";

import { itemAt } from "../src/lib/item-at.ts";

const DESTINATION = "public/licences.txt";
const LICENCE_FILE =
  /^(?:.+\.)?(?:licen[sc]e(?:[-_][\w-]+)?|copying|copyright|notice|sources|third-party(?:-notices)?)(?:\.(?:md|txt))?$/iu;
const LINE = "=".repeat(80);
const INTRODUCTION = `The licences of Floorfable and of the open-source software it's made with

Floorfable's own licence comes first. After it is a list of every package that
Floorfable runs with, and then the licence texts that came with them. Some of
the packages only help to build Floorfable. A text that several packages share
is here once, below the names of all of them.

libvips opens and resizes pictures on the server. It's used under the GNU Lesser
General Public License, version 3 (LGPL-3.0-or-later), and so are some of the
libraries inside it, which are listed under its name below. It's an unchanged
file of its own (libvips-cpp.so), so you can put another version in its place.
Its source code and the way it's built are at
https://github.com/lovell/sharp-libvips. The LGPL and the GPL it builds on are at
https://www.gnu.org/licenses/lgpl-3.0.txt and
https://www.gnu.org/licenses/gpl-3.0.txt, and in Floorfable's Docker image in
/usr/share/common-licenses.

Next.js also brings core-js by Denis Pushkarev into the pages, under the MIT
licence: https://github.com/zloirock/core-js/blob/master/LICENSE

The Docker image has the notices of Node.js in /nodejs/LICENSE and those of its
Debian packages in /usr/share/doc.`;

const LOCKFILE = z.object({
  packages: z.record(
    z.string(),
    z.object({
      dev: z.boolean().default(false),
      devOptional: z.boolean().default(false),
      optional: z.boolean().default(false),
      peer: z.boolean().default(false),
    }),
  ),
});
const AUTHOR = z
  .union([z.string(), z.object({ name: z.string() }).transform(({ name }) => name), z.unknown().transform(() => "")])
  .transform((author) => author.replace(/ [<(].*$/u, ""));
const MANIFEST = z.object({
  name: z.string(),
  version: z.string().default(""),
  author: AUTHOR.default(""),
  license: z
    .unknown()
    .default(null)
    .transform((licence) => (typeof licence === "string" ? licence : "its package.json names no licence")),
});
const BUNDLED = MANIFEST.extend({ license: z.string() });

type Locked = z.infer<typeof LOCKFILE>["packages"][string];
type Notice = { place: string; text: string };
type Manifest = z.infer<typeof MANIFEST>;
type Contents = { names: string[]; notices: Notice[] };

const { packages } = LOCKFILE.parse(JSON.parse(await readFile("package-lock.json", "utf8")));
const folders = Object.entries(packages).flatMap(([folder, locked]) => (isShipped(folder, locked) ? [folder] : []));
const contents = await Promise.all(folders.map(async (folder) => openPackage(folder)));
const publicFiles = await findFiles("public");
const ownLicences = publicFiles.filter((file) => isLicence(file) && !file.startsWith("pdfjs/"));
const ownNotices = await readNotices("Floorfable", "public", ownLicences);

await writeFile(
  DESTINATION,
  [
    INTRODUCTION,
    await readFile("LICENSE.md", "utf8"),
    contents.flatMap(({ names }) => names).join("\n"),
    ...mergeEqualTexts([...ownNotices, ...contents.flatMap(({ notices }) => notices)]),
  ]
    .map((part) => part.trim())
    .join(`\n\n${LINE}\n\n`)
    .concat("\n"),
);

function isShipped(folder: string, { dev, devOptional, optional, peer }: Locked): boolean {
  const isOnlyForDevelopment = dev || devOptional || (optional && peer);
  const isForAnotherSystem = optional && !existsSync(folder);
  return folder !== "" && !isOnlyForDevelopment && !isForAnotherSystem;
}

async function openPackage(folder: string): Promise<Contents> {
  const files = await findFiles(folder);
  const manifest = MANIFEST.parse(await readJson(path.join(folder, "package.json")));
  const title = `${manifest.name} ${manifest.version}`;
  const licences = files.filter((file) => isLicence(file));
  const hasOwn = licences.some((file) => path.dirname(file) === ".");
  const notices = await readNotices(title, folder, licences);
  return {
    names: [
      hasOwn ? `${title}: ${manifest.license}` : describeBare(title, manifest),
      ...(await nameBundled(title, folder, files)),
    ],
    notices: hasOwn ? notices : [...(await readFromReadme(title, folder, files)), ...notices],
  };
}

async function nameBundled(title: string, folder: string, files: string[]): Promise<string[]> {
  const withLicence = new Set(files.filter((file) => isLicence(file)).map((file) => path.dirname(file)));
  const manifests = files.filter((file) => {
    const inside = path.dirname(file);
    return path.basename(file) === "package.json" && inside !== "." && !withLicence.has(inside);
  });
  const bundled = await Promise.all(manifests.map(async (file) => readJson(path.join(folder, file))));
  return bundled.flatMap((json) => {
    const { data } = BUNDLED.safeParse(json);
    return data ? [`  ${describeBare(`${data.name}, inside ${title}`, data)}`] : [];
  });
}

function describeBare(title: string, { author, license }: Manifest): string {
  const by = author === "" ? "" : `, by ${author}`;
  return `${title}${by}: ${license} (it comes without a licence file)`;
}

async function readNotices(title: string, folder: string, files: string[]): Promise<Notice[]> {
  return Promise.all(
    files.map(async (file) => ({
      place: `${title}: ${file}`,
      text: await readFile(path.join(folder, file), "utf8"),
    })),
  );
}

async function readFromReadme(title: string, folder: string, files: string[]): Promise<Notice[]> {
  const readme = files.find((file) => /^readme\.md$/iu.test(file));
  if (readme === undefined) {
    return [];
  }
  const text = await readFile(path.join(folder, readme), "utf8");
  return text
    .split(/^(?=#+ )/mu)
    .filter((section) => /^#+ .*\blicen[sc](?:e|ing)\b/iu.test(section))
    .map((section) => ({ place: `${title}: ${readme}`, text: section }));
}

function mergeEqualTexts(all: Notice[]): string[] {
  const same = Map.groupBy(all, ({ text }) => text.replaceAll(/\s+/gu, " ").trim());
  return [...same.values()].map((equal) => {
    const places = equal.map(({ place }) => place).join("\n");
    return `${places}\n\n${itemAt(equal, 0).text.trim()}`;
  });
}

function isLicence(file: string): boolean {
  return LICENCE_FILE.test(path.basename(file));
}

async function findFiles(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)))
    .filter((file) => !file.split(path.sep).includes("node_modules"))
    .toSorted();
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, "utf8"));
}
