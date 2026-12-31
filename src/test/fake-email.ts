import { vi } from "vitest";

import type { sendEmail as realSendEmail } from "../server/email.ts";

export const canSendEmail = (): boolean => true;
export const sendEmail = vi.fn<typeof realSendEmail>();
