import type { Refusal } from "../lib/api-replies.ts";
import { AppError } from "./app-error.ts";

type Refused = { status: number; reason: Refusal | undefined };

export class RefusedError extends AppError {
  override name = "RefusedError";
  readonly status: number;
  readonly reason: Refusal | undefined;

  constructor(message: string, { status, reason }: Refused) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}
