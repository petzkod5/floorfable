import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";

const FOLDERS = ["src/server/migrations", "services/catalog/src/migrations"];
const NOT_MIGRATIONS = new Set(["index.ts", "migration.ts"]);
const DESTRUCTIVE = /\bDROP\s+(?:TABLE|COLUMN)\b|\bRENAME\b|\bALTER\s+(?:COLUMN\s+)?\w+\s+(?:SET\s+DATA\s+)?TYPE\b/iu;
const CONTRACT = /--\s*contract:\s*\S/iu;

const base = process.argv.at(2);

async function findProblem(file: string): Promise<string | null> {
  const source = await readFile(file, "utf8");
  const found = DESTRUCTIVE.exec(source);
  if (found === null || CONTRACT.test(source)) {
    return null;
  }
  return `${file}: ${found[0]} can break the version before it.`;
}

async function check(against: string): Promise<void> {
  const diff = execFileSync("git", ["diff", "--name-only", "--diff-filter=AM", against, "--", ...FOLDERS], {
    encoding: "utf8",
  });
  const changed = diff.split("\n").filter((file) => file.endsWith(".ts") && !NOT_MIGRATIONS.has(path.basename(file)));
  const found = await Promise.all(changed.map(async (file) => findProblem(file)));
  const problems = found.filter((problem) => problem !== null);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(
      "Split the change into an expand release and a later contract release, or add '-- contract: <why it is safe>' to the migration. See docs/design-notes.md.",
    );
    process.exitCode = 1;
    return;
  }
  console.info(`Checked ${changed.length} changed migrations against ${against}.`);
}

if (base === undefined) {
  console.error("Say which commit to compare with: node scripts/check-migrations.ts <base>");
  process.exitCode = 2;
} else {
  await check(base);
}
