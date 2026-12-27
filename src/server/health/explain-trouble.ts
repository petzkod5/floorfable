import { S3ServiceException } from "@aws-sdk/client-s3";
import { DatabaseError } from "pg";
import { ZodError } from "zod";

import { StorageError } from "../storage.ts";

type Trouble = { cause: string; reason: string };

const NAMES_LOGIN_OR_ADDRESS = /^(?:28|3D)/u;

export function explainTrouble(error: unknown): Trouble {
  if (error instanceof StorageError) {
    return explainTrouble(error.cause);
  }
  if (error instanceof ZodError) {
    const names = error.issues.map(({ path }) => path.join(".")).join(", ");
    return { cause: names, reason: `The value of ${names} isn't one that Floorfable knows.` };
  }
  if (error instanceof S3ServiceException) {
    const answer = `${error.name} ${error.$metadata.httpStatusCode ?? ""}`.trim();
    return { cause: answer, reason: `It answered ${answer}.` };
  }
  const code = codeOf(error);
  if (code === null) {
    const words = error instanceof Error ? error.message : "Nobody knows why.";
    return { cause: words, reason: words };
  }
  const mayBeQuoted = error instanceof DatabaseError && !NAMES_LOGIN_OR_ADDRESS.test(code);
  return { cause: code, reason: mayBeQuoted ? `${error.message} (${code})` : code };
}

function codeOf(error: unknown): string | null {
  return error instanceof Error && "code" in error && typeof error.code === "string" ? error.code : null;
}
