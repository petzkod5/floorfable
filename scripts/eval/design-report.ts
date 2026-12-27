export type DesignResult = {
  home: string;
  profile: string;
  firstTry: number;
  rooms: number;
  budget: number;
  pieces: number;
  dollars: number;
  seconds: number;
  problem: string | null;
};

const HEADINGS = ["home", "profile", "first try", "rooms", "budget", "pieces", "price", "seconds"];
const COLUMN_WIDTH = 11;
const PERCENT = 100;

export function printDesigns(results: DesignResult[]): void {
  printRow(HEADINGS);
  for (const { home, profile, firstTry, rooms, budget, pieces, dollars, seconds } of results) {
    const shares = [firstTry, rooms, budget].map((share) => `${Math.round(share * PERCENT)}%`);
    printRow([home, profile, ...shares, String(pieces), `$${dollars.toFixed(4)}`, seconds.toFixed(0)]);
  }
  for (const { home, profile, problem } of results) {
    if (problem !== null) {
      console.info(`FAILED ${home} ${profile}: ${problem}`);
    }
  }
}

function printRow(cells: string[]): void {
  console.info(cells.map((cell) => cell.padEnd(COLUMN_WIDTH)).join(""));
}
