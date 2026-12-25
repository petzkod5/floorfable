import { AppError } from "../app-error.ts";

export function explainProblem(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "Something went wrong. Try again.";
}
