import { NO_ANSWER } from "../lib/no-answer.ts";
import { AppError } from "./app-error.ts";

export class NoAnswerError extends AppError {
  override name = "NoAnswerError";

  constructor(cause: unknown) {
    super(NO_ANSWER, { cause });
  }
}
