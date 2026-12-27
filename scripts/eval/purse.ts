import { affordableTokens, costOf, worstCostOf } from "../../src/server/claude-cost.ts";
import { MAX_REPLY_TOKENS, readAnswer, sendToClaude } from "../../src/server/claude.ts";
import type { ClaudeQuestion } from "../../src/server/claude.ts";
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
    const message = await sendToClaude({ ...question, mostTokens }, new AbortController().signal);
    this.spent += costOf(message, model).dollars - worst;
    return readAnswer(question, message);
  }
}
