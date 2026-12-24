import { promisify } from "node:util";

import { createTransport } from "nodemailer";

import { isProduction } from "./env.ts";
import { findMailServer } from "./mail-server.ts";
import type { MailServer } from "./mail-server.ts";

type Email = { to: string; subject: string; text: string };

const ENCRYPTED_FROM_THE_START = 465;
const PATIENCE_MS = 15_000;

const print = promisify((text: string, onDone: (error?: Error | null) => void): void => {
  process.stdout.write(text, onDone);
});

export function canSendEmail(): boolean {
  return findMailServer() !== null || !isProduction();
}

export async function sendEmail(email: Email): Promise<void> {
  const server = findMailServer();
  if (server) {
    await sendThrough(server, email);
    return;
  }
  if (isProduction()) {
    throw new Error(`"${email.subject}" wasn't sent: no email service is set up. See SMTP_HOST in .env.example.`);
  }
  await print(`\nEmail to ${email.to}: ${email.subject}\n${email.text}\n`);
}

async function sendThrough({ host, port, user, password, from }: MailServer, email: Email): Promise<void> {
  const transport = createTransport({
    host,
    port,
    secure: port === ENCRYPTED_FROM_THE_START,
    requireTLS: true,
    auth: { user, pass: password },
    connectionTimeout: PATIENCE_MS,
    greetingTimeout: PATIENCE_MS,
    socketTimeout: PATIENCE_MS,
  });
  await transport.sendMail({ from, ...email });
}
