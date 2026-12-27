import { askForEval, MAX_REPLY_TOKENS } from "../../src/server/ai/ask-claude.ts";
import { affordableTokens, worstCostOf } from "../../src/server/ai/claude-cost.ts";
import { toAsking } from "../../src/server/ai/claude.ts";
import type { ClaudeQuestion } from "../../src/server/ai/claude.ts";
import { DESIGNER } from "../../src/server/worker/design/designer.ts";
import type { Designer } from "../../src/server/worker/design/designer.ts";

const UNSEEN_BYTES = 4000;
const FEWEST_TOKENS = 2000;

export class Purse {
  readonly #most: number;
  spent = 0;
  isEmpty = false;

  constructor(most: number) {
    this.#most = most;
  }

  readonly designer: Designer = {
    settings: DESIGNER,
    ask: async (_step, question) => this.#ask(question),
    note: (step) => console.info(step),
  };

  async #ask<Answer>(question: ClaudeQuestion<Answer>): Promise<Answer> {
    const { model } = question.settings;
    const { system, content, format } = question;
    const inputBytes = Buffer.byteLength(JSON.stringify([system, content, format.schema])) + UNSEEN_BYTES;
    const mostTokens = Math.min(MAX_REPLY_TOKENS, affordableTokens(model, inputBytes, this.#most - this.spent));
    if (mostTokens < FEWEST_TOKENS) {
      this.isEmpty = true;
      throw new Error("The spending limit is reached.");
    }
    const worst = worstCostOf(model, inputBytes, mostTokens);
    this.spent += worst;
    const heard = await askForEval(toAsking({ ...question, mostTokens }));
    this.spent += (heard.cost?.dollars ?? worst) - worst;
    if (heard.outcome !== "answered") {
      throw new Error(`Claude's answer couldn't be used: ${heard.outcome}`);
    }
    return heard.answer;
  }
}
