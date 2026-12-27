import type { DesignStep } from "../../../lib/design/design.ts";
import type { ClaudeQuestion, Settings } from "../../ai/claude.ts";

export type Designer = {
  settings: Settings;
  ask: <Answer>(step: DesignStep, question: ClaudeQuestion<Answer>) => Promise<Answer>;
  note: (step: DesignStep) => Promise<void> | void;
};

export const DESIGNER: Settings = { model: "claude-sonnet-5-6", effort: "medium" };
