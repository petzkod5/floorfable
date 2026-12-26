import { z } from "zod";

const CONNECTION_PROBLEMS = new Set(["ECONNECTION", "EDNS", "ESOCKET", "ETIMEDOUT", "ETLS"]);
const NEVER_CONNECTED = new Set(["CONNECT_TIMEOUT", "GREETING_TIMEOUT", "UPGRADE_TIMEOUT"]);

const addressSchema = z.object({ syscall: z.string().optional() });
const failureSchema = z.object({
  code: z.string(),
  message: z.string(),
  originalCode: z.string().default("it couldn't be reached"),
  syscall: z.string().optional(),
  errors: z.array(addressSchema).optional(),
  timeoutType: z.string().optional(),
  response: z.string().optional(),
  responseCode: z.number().optional(),
});
type Failure = z.infer<typeof failureSchema>;
type Attempt = { subject: string; longestSeconds: number };

export class EmailError extends Error {
  override readonly name = "EmailError";
  readonly isWorthAnotherTry: boolean;

  constructor(subject: string, reason: string, isWorthAnotherTry = false) {
    super(`"${subject}" wasn't sent: ${reason}.`);
    this.isWorthAnotherTry = isWorthAnotherTry;
  }
}

export function explainWithoutSecrets(error: unknown, { subject, longestSeconds }: Attempt): EmailError {
  const failure = failureSchema.safeParse(error).data;
  return failure
    ? new EmailError(subject, reasonFor(failure, longestSeconds), wasSurelyNotTaken(failure))
    : new EmailError(subject, "the email service failed");
}

function wasSurelyNotTaken({ code, syscall, errors, timeoutType, responseCode }: Failure): boolean {
  if (responseCode !== undefined) {
    return responseCode >= 400 && responseCode < 500;
  }
  const triedAddresses = errors ?? [{ syscall }];
  return (
    code === "EDNS" ||
    triedAddresses.every((address) => address.syscall === "connect") ||
    NEVER_CONNECTED.has(timeoutType ?? "")
  );
}

function reasonFor(failure: Failure, longestSeconds: number): string {
  const { code, response, responseCode } = failure;
  if (code === "EABORT") {
    return `the email service took longer than ${longestSeconds} seconds`;
  }
  if (response === undefined && CONNECTION_PROBLEMS.has(code)) {
    return `${failure.message || failure.originalCode} (${code})`;
  }
  if (code === "ETLS") {
    return "the email service wouldn't encrypt the connection";
  }
  return responseCode === undefined ? `it failed with ${code}` : `the email service answered ${responseCode} (${code})`;
}
