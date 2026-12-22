import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { parse } from "oxc-parser";

type FindComments = (file: string, source: string) => Promise<number[]> | number[];

const SCRIPT_EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];
const CSS_COMMENT = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?<comment>\/\*)(?:[\s\S]*?\*\/|[\s\S]*)/gu;
const JSON_COMMENT = /"(?:\\.|[^"\\])*"|(?<comment>\/[/*])/gu;
const MARKUP_COMMENT = /(?<comment><!--)/gu;
const HASH_COMMENT = /(?<=^|\s)(?<comment>#(?!!))/gmu;

const FINDERS = new Map<string, FindComments>([
  ...SCRIPT_EXTENSIONS.map((extension) => [extension, findInScript] as const),
  [".css", matchComments(CSS_COMMENT)],
  [".json", matchComments(JSON_COMMENT)],
  [".jsonc", matchComments(JSON_COMMENT)],
  [".html", matchComments(MARKUP_COMMENT)],
  [".svg", matchComments(MARKUP_COMMENT)],
  [".yml", matchComments(HASH_COMMENT)],
  [".yaml", matchComments(HASH_COMMENT)],
  [".sh", matchComments(HASH_COMMENT)],
  [".toml", matchComments(HASH_COMMENT)],
]);

const present = listFiles("--cached", "--others", "--exclude-standard", "--deduplicate");
const deleted = new Set(listFiles("--deleted"));
const reports = await Promise.all(present.filter((file) => !deleted.has(file)).map(async (file) => checkFile(file)));
const places = reports.flat();

for (const place of places) {
  console.error(`${place} Comments are banned. Delete it and say the same through names and structure.`);
}
if (places.length > 0) {
  process.exitCode = 1;
} else {
  console.info("No comments found.");
}

function listFiles(...flags: string[]): string[] {
  const output = execFileSync("git", ["ls-files", "-z", ...flags], { encoding: "utf8" });
  return output.split("\0").filter((file) => file !== "");
}

async function checkFile(file: string): Promise<string[]> {
  const findComments = FINDERS.get(path.extname(file).toLowerCase());
  if (!findComments) {
    return [];
  }
  const source = await readFile(file, "utf8");
  const starts = await findComments(file, source);
  return starts.map((start) => {
    const linesBefore = source.slice(0, start).split("\n");
    const column = (linesBefore.at(-1)?.length ?? 0) + 1;
    return `${file}:${linesBefore.length}:${column}`;
  });
}

async function findInScript(file: string, source: string): Promise<number[]> {
  const { comments, errors } = await parse(file, source);
  if (errors.length > 0) {
    throw new Error(`${file} couldn't be parsed: ${errors.map(({ message }) => message).join(", ")}`);
  }
  return comments.map(({ start }) => start);
}

function matchComments(pattern: RegExp): FindComments {
  return (_, source) =>
    [...source.matchAll(pattern)].filter(({ groups }) => groups?.["comment"] !== undefined).map(({ index }) => index);
}
