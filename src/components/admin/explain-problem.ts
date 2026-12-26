import { AppError } from "../app-error.ts";
import { RefusedError } from "../refused-error.ts";

const SERVER_FAILED = 500;

export function explainProblem(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "Something went wrong. Try again.";
}

export function wasRefused(error: unknown): boolean {
  return error instanceof RefusedError && error.status < SERVER_FAILED;
}
