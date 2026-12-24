import { z } from "zod";

import { findSetting } from "./env.ts";

export type MailServer = { host: string; port: number; user: string; password: string; from: string };

const USUAL_PORT = 587;
const portSchema = z.coerce.number().int().min(1).max(65_535);

export function findMailServer(): MailServer | null {
  const host = findSetting("SMTP_HOST");
  const user = findSetting("SMTP_USER");
  const password = findSetting("SMTP_PASSWORD");
  const from = findSetting("EMAIL_FROM");
  if (host === null || user === null || password === null || from === null) {
    return null;
  }
  return { host, port: portSchema.parse(findSetting("SMTP_PORT") ?? USUAL_PORT), user, password, from };
}
