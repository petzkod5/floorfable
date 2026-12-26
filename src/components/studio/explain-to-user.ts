import { UnusablePlanError } from "../../lib/plan/build.ts";
import { AppError } from "../app-error.ts";
import { isMissingFile, RELOAD_FOR_FILES } from "../missing-files.ts";
import { DocumentError } from "./document.ts";

export function explainToUser(error: unknown): string {
  if (error instanceof AppError || error instanceof DocumentError || error instanceof UnusablePlanError) {
    return error.message;
  }
  console.error(error);
  if (isMissingFile(error)) {
    return RELOAD_FOR_FILES;
  }
  return "Something went wrong while opening that plan. Try again.";
}
