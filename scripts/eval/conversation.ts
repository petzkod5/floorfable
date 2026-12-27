import { CALLS_IN_A_ROW } from "../../src/lib/assistant/conversation.ts";
import type { ActionResult, Step, Wanted } from "../../src/lib/assistant/conversation.ts";
import { describePlace } from "../../src/lib/assistant/describe-place.ts";
import { groundFloor } from "../../src/lib/home/home.ts";
import type { Home } from "../../src/lib/home/home.ts";
import { askForEval } from "../../src/server/ai/ask-claude.ts";
import { talkAsking } from "../../src/server/ai/talk.ts";
import type { TalkAnswer, Turn } from "../../src/server/ai/talk.ts";
import { toTurn } from "../../src/server/assistant/continue-message.ts";
import { firstExchange } from "../../src/server/assistant/first-exchange.ts";
import { ASSISTANT_SETTINGS } from "../../src/server/worker/assistant/answer-message.ts";
import { ASSISTANT_PROMPT } from "../../src/server/worker/assistant/prompt.ts";
import { TOOLS } from "../../src/server/worker/assistant/tools.ts";
import { EvalBench } from "./eval-bench.ts";

type Exchange = { words: string; answer: string; steps: Step[]; calls: number; dollars: number; seconds: number };

const MOST_CALLS = 2 * CALLS_IN_A_ROW;

export class Conversation {
  readonly #bench = new EvalBench();
  readonly exchanges: Exchange[] = [];
  readonly refusals: string[] = [];
  readonly #canSpend: () => boolean;
  readonly #pay: (dollars: number) => void;

  constructor(canSpend: () => boolean, pay: (dollars: number) => void) {
    this.#canSpend = canSpend;
    this.#pay = pay;
  }

  get home(): Home {
    return this.#bench.opened.home;
  }

  async say(words: string): Promise<void> {
    const { opened } = this.#bench;
    const home = describePlace(opened, { mode: "plan", shown: groundFloor(opened.home), pose: null });
    const exchange: Exchange = { words, answer: "", steps: [], calls: 0, dollars: 0, seconds: 0 };
    const turns = firstExchange({ home, words }, this.exchanges);
    this.exchanges.push(exchange);
    const started = Date.now();
    try {
      exchange.answer = await this.#answer(turns, exchange);
    } finally {
      exchange.seconds = (Date.now() - started) / 1000;
    }
  }

  async #answer(turns: Turn[], exchange: Exchange): Promise<string> {
    const answer = await this.#ask(turns, exchange);
    if (answer.kind === "said") {
      return answer.words;
    }
    const results = await this.#performAll(answer.wanted);
    exchange.steps.push(...results.map(({ step }) => step));
    const said: Turn[] = [...turns, { role: "assistant", content: answer.content }];
    return this.#answer([...said, toTurn(said, results)], exchange);
  }

  async #ask(messages: Turn[], exchange: Exchange): Promise<TalkAnswer> {
    if (exchange.calls === MOST_CALLS || !this.#canSpend()) {
      throw new Error(exchange.calls === MOST_CALLS ? `No end after ${MOST_CALLS} calls` : "The limit is reached");
    }
    exchange.calls += 1;
    const talk = { settings: ASSISTANT_SETTINGS, system: ASSISTANT_PROMPT, tools: TOOLS, messages };
    const heard = await askForEval(talkAsking(talk));
    const dollars = heard.cost?.dollars ?? 0;
    exchange.dollars += dollars;
    this.#pay(dollars);
    if (heard.outcome !== "answered") {
      throw new Error(`Claude's answer couldn't be used: ${heard.outcome}`);
    }
    return heard.answer;
  }

  async #performAll(all: Wanted[]): Promise<ActionResult[]> {
    const bench = this.#bench;
    const { refusals } = this;
    async function* results(): AsyncGenerator<ActionResult> {
      for (const wanted of all) {
        yield bench.perform(wanted);
      }
    }
    const performed = await Array.fromAsync(results());
    refusals.push(
      ...performed.flatMap(({ step, answer }, index) =>
        step.outcome === "refused" ? [`${all[index]?.name} ${answer} ${JSON.stringify(all[index]?.input)}`] : [],
      ),
    );
    return performed;
  }
}
