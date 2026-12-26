type Explanation = { status: number; words: string; advice?: string };

const CANT_READ_NOW = "Floorfable can't read plans right now. Try again later. Your Fables are safe.";

const EXPLANATIONS = {
  paused: {
    status: 503,
    words: "Readings are paused. Your Fables are safe.",
    advice:
      "Claude reads nothing more, because a spend limit was reached or the credit ran out. In the Claude Console, raise the limit of the organization (https://platform.claude.com/spending/spend-limits) or of the workspace, or add credit under Billing. The cause below says which.",
  },
  "no-key": {
    status: 503,
    words: CANT_READ_NOW,
    advice:
      "There is no key for Claude. On your own computer, run ant auth login or set ANTHROPIC_API_KEY in .env.local. On a server, set ANTHROPIC_API_KEY in its environment. Then restart the app.",
  },
  "key-refused": {
    status: 503,
    words: CANT_READ_NOW,
    advice:
      "Claude refused the key. Check it and its workspace at https://platform.claude.com/keys/api-keys. On your own computer, run ant auth login or correct ANTHROPIC_API_KEY in .env.local. On a server, correct ANTHROPIC_API_KEY in its environment. Then restart the app.",
  },
  busy: { status: 429, words: "Too many plans are being read right now. Wait a minute and try again." },
  overloaded: { status: 503, words: "Claude is overloaded right now. Try again later." },
  unreachable: {
    status: 503,
    words: "Claude can't be reached right now. Try again in a few minutes.",
    advice: "Claude couldn't be reached. Check the server's connection to the internet and ANTHROPIC_BASE_URL, if set.",
  },
  declined: { status: 422, words: "Claude declined to read this picture. Try a different one." },
  "too-detailed": {
    status: 422,
    words: "This plan is too detailed to read in one go. Crop it to a single floor.",
  },
  incomplete: { status: 503, words: "The plan came back incomplete. Try again." },
  failed: { status: 500, words: "Something went wrong while reading the plan. Try again in a few minutes." },
} satisfies Record<string, Explanation>;

export type ReadingProblem = keyof typeof EXPLANATIONS;

export const READING_PROBLEMS: Record<ReadingProblem, Explanation> = EXPLANATIONS;
