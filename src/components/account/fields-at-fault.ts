import { LOCKED_OUT } from "../../lib/auth-messages.ts";

export type FieldName = "email" | "password";

const AT_FAULT = new Map<string, FieldName[]>([
  ["INVALID_EMAIL_OR_PASSWORD", ["email", "password"]],
  ["INVALID_EMAIL", ["email"]],
  [LOCKED_OUT, ["email"]],
  ["PASSWORD_TOO_SHORT", ["password"]],
  ["PASSWORD_TOO_LONG", ["password"]],
]);

export function fieldsAtFault(code: string | undefined): FieldName[] {
  return AT_FAULT.get(code ?? "") ?? [];
}
