import { promisify } from "node:util";

import { createTransport } from "nodemailer";

import { EmailError, explainWithoutSecrets } from "./email-error.ts";
import { isProduction } from "./env.ts";
import { findSmtpSettings } from "./smtp-settings.ts";
import type { SmtpSettings } from "./smtp-settings.ts";

export type Email = { to: string; subject: string; text: string };

const TLS_FROM_THE_START = 465;
const MAX_STEP_MS = 10_000;
const MAX_GREETING_MS = 8000;
const MAX_SENDING_SECONDS = 15;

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
    if (problem) {
      throw problem;
    }
    return;
  }
  if (isProduction()) {
    throw new EmailError(email.subject, "no email service is set up, see .env.example");
  }
  await print(`\nEmail to ${email.to}: ${email.subject}\n${email.text}\n`);
}

async function findProblemSending(settings: SmtpSettings, email: Email): Promise<EmailError | null> {
  const { host, port, user, password, from } = settings;
  const service = createTransport({
    host,
    port,
    secure: port === TLS_FROM_THE_START,
    requireTLS: true,
    tls: { rejectUnauthorized: true },
    auth: { user, pass: password },
    connectionTimeout: MAX_STEP_MS,
    greetingTimeout: MAX_GREETING_MS,
    socketTimeout: MAX_STEP_MS,
  });
  try {
    await service.sendMail({
      from,
      to: { name: "", address: email.to },
      subject: email.subject,
      text: email.text,
      signal: AbortSignal.timeout(MAX_SENDING_SECONDS * 1000),
    });
    return null;
  } catch (error) {
    return explainWithoutSecrets(error, { subject: email.subject, longestSeconds: MAX_SENDING_SECONDS });
  }
}
