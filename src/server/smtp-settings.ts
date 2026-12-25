import addressparser from "nodemailer/lib/addressparser";
import { z } from "zod";

import { hasText } from "../lib/has-text.ts";
import { findSetting } from "./env.ts";

type Sender = { name: string; address: string };
export type SmtpSettings = { host: string; port: number; user: string; password: string; from: Sender };

const NEEDED = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "EMAIL_FROM"];
const USUAL_PORT = "587";

const portSchema = z.string().regex(/^\d+$/u).transform(Number).pipe(z.int().min(1).max(65_535));

export function checkSmtpSettings(): void {
  findSmtpSettings();
}

export function findSmtpSettings(): SmtpSettings | null {
  const host = findSetting("SMTP_HOST");
  const user = findSetting("SMTP_USER");
  const password = findSetting("SMTP_PASSWORD");
  const from = findSetting("EMAIL_FROM");
  if (host === null || user === null || password === null || from === null) {
    refusePartial();
    return null;
  }
  return { host, port: findPort(), user, password, from: readSender(from) };
}

function refusePartial(): void {
  const missing = NEEDED.filter((name) => findSetting(name) === null);
  if (missing.length < NEEDED.length || findSetting("SMTP_PORT") !== null) {
    throw new Error(`Email is only partly set up. Set ${missing.join(", ")} too, or clear all five. See .env.example.`);
  }
}

function findPort(): number {
  const port = portSchema.safeParse(findSetting("SMTP_PORT") ?? USUAL_PORT);
  if (!port.success) {
    throw new Error("SMTP_PORT takes a port number, such as 587 or 465.");
  }
  return port.data;
}

function readSender(from: string): Sender {
  const [sender, ...others] = addressparser(from);
  if (!hasText(sender?.address) || others.length > 0) {
    throw new Error("EMAIL_FROM takes one address, such as no-reply@example.com or Floorfable <no-reply@example.com>.");
  }
  return { name: sender.name, address: sender.address };
}
