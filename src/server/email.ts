import { promisify } from "node:util";

import { createTransport } from "nodemailer";
import { z } from "zod";

import { isProduction } from "./env.ts";
import { findSmtpSettings } from "./smtp-settings.ts";
import type { SmtpSettings } from "./smtp-settings.ts";

export type Email = { to: string; subject: string; text: string };

const TLS_FROM_THE_START = 465;
const MAX_STEP_MS = 10_000;
const MAX_SENDING_MS = 15_000;
const CONNECTION_PROBLEMS = new Set(["ECONNECTION", "EDNS", "ESOCKET", "ETIMEDOUT", "ETLS"]);

const failureSchema = z.object({
  code: z.string(),
  message: z.string(),
  originalCode: z.string().default("it couldn't be reached"),
  response: z.string().optional(),
  responseCode: z.number().optional(),
});

const print = promisify((text: string, onDone: (error?: Error | null) => void): void => {
  process.stdout.write(text, onDone);
});

export function canSendEmail(): boolean {
  return !isProduction() || findSmtpSettings() !== null;
}

export async function sendEmail(email: Email): Promise<void> {
  const settings = findSmtpSettings();
  if (settings) {
    const problem = await findProblemSending(settings, email);
    if (problem !== null) {
      throw new Error(`"${email.subject}" wasn't sent: ${problem}.`);
    }
    return;
  }
  if (isProduction()) {
    throw new Error(`"${email.subject}" wasn't sent: no email service is set up. See .env.example.`);
  }
  await print(`\nEmail to ${email.to}: ${email.subject}\n${email.text}\n`);
}

async function findProblemSending(settings: SmtpSettings, email: Email): Promise<string | null> {
  const { host, port, user, password, from } = settings;
  const service = createTransport({
    host,
    port,
    secure: port === TLS_FROM_THE_START,
    requireTLS: true,
    tls: { rejectUnauthorized: true },
    auth: { user, pass: password },
    connectionTimeout: MAX_STEP_MS,
    greetingTimeout: MAX_STEP_MS,
    socketTimeout: MAX_STEP_MS,
  });
  try {
    await service.sendMail({
      from,
      to: { name: "", address: email.to },
      subject: email.subject,
      text: email.text,
      signal: AbortSignal.timeout(MAX_SENDING_MS),
    });
    return null;
  } catch (error) {
    return explainWithoutSecrets(error);
  }
}

function explainWithoutSecrets(error: unknown): string {
  const failure = failureSchema.safeParse(error).data;
  if (!failure) {
    return "the email service failed";
  }
  const { code, response, responseCode } = failure;
  if (code === "EABORT") {
    return `the email service took longer than ${MAX_SENDING_MS / 1000} seconds`;
  }
  if (response === undefined && CONNECTION_PROBLEMS.has(code)) {
    return `${failure.message || failure.originalCode} (${code})`;
  }
  if (code === "ETLS") {
    return "the email service wouldn't encrypt the connection";
  }
  return responseCode === undefined ? `it failed with ${code}` : `the email service answered ${responseCode} (${code})`;
}
