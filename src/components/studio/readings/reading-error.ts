import type { ReadingProblem } from "../../../lib/readings.ts";
import { AppError } from "../../app-error.ts";

export const WORDS: Record<ReadingProblem, string> = {
  busy: "Claude is busy right now. Try again in a few minutes.",
  unreachable: "Claude can't be reached right now. Try again in a few minutes.",
  "spend-limit": "Readings are paused. Your Fables are safe.",
  misconfigured: "Floorfable can't read plans right now. Try again later. Your Fables are safe.",
  declined: "Claude declined to read this picture. Try a different one.",
  "too-detailed": "This plan is too detailed to read in one go. Crop it to a single floor.",
  "bad-answer": "The plan came back incomplete. Try again.",
  "unusable-plan": "No home could be built from this plan. Try a sharper or more tightly cropped picture.",
  "unreadable-picture": "That picture couldn't be opened. Use a JPG, PNG, WebP or GIF of up to 50 megapixels.",
  "signed-out": "You were signed out before this plan was read. Try again.",
  interrupted: "Something interrupted the reading of this plan. Try again.",
};
const ABOUT_THE_PICTURE = new Set<ReadingProblem>(["declined", "too-detailed", "bad-answer"]);

export class ReadingError extends AppError {
  override name = "ReadingError";
  readonly isAboutThePicture: boolean;

  constructor(problem: ReadingProblem) {
    super(WORDS[problem]);
    this.isAboutThePicture = ABOUT_THE_PICTURE.has(problem);
  }
}
