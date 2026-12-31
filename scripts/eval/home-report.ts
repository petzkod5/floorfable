export type HomeResult = {
  wish: string;
  messages: number;
  calls: number;
  refused: number;
  dollars: number;
  seconds: number;
  area: number;
  faults: string[];
  misses: string[];
  changed: string[] | null;
  problem: string | null;
};

const HEADINGS = ["wish", "check", "wishes met", "size", "messages", "calls", "refused", "price", "seconds"];
const COLUMN_WIDTH = 12;

export function printHomes(results: HomeResult[]): void {
  printRow(HEADINGS);
  for (const { wish, faults, misses, area, messages, calls, refused, dollars, seconds, problem } of results) {
    printRow([
      wish,
      faults.length === 0 && problem === null ? "passes" : "FAILS",
      misses.length === 0 ? "yes" : "no",
      `${area.toFixed(0)} m²`,
      String(messages),
      String(calls),
      String(refused),
      `$${dollars.toFixed(3)}`,
      seconds.toFixed(0),
    ]);
  }
  for (const { wish, faults, misses, changed, problem } of results) {
    const notes = [...(problem === null ? [] : [problem]), ...faults, ...misses];
    if (changed) {
      notes.push(`the later wish changed ${changed.length > 0 ? changed.join(", ") : "no room"}`);
    }
    for (const note of notes) {
      console.info(`${wish}: ${note}`);
    }
  }
}

function printRow(cells: string[]): void {
  console.info(cells.map((cell) => cell.padEnd(COLUMN_WIDTH)).join(""));
}
