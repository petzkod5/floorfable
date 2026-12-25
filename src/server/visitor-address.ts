import type { BetterAuthOptions } from "better-auth";
import { z } from "zod";

import { findSetting } from "./env.ts";
import { findTrustedProxies } from "./trusted-proxies.ts";

type VisitorAddress = NonNullable<NonNullable<BetterAuthOptions["advanced"]>["ipAddress"]>;

const headerNameSchema = z
  .string()
  .trim()
  .regex(/^[\w!#$%&'*+.^`|~-]+$/u);

export function findVisitorAddress(): VisitorAddress {
  const trustedProxies = findTrustedProxies();
  const header = findVisitorHeader();
  return header === null ? { trustedProxies } : { ipAddressHeaders: [header] };
}

function findVisitorHeader(): string | null {
  const setting = findSetting("VISITOR_ADDRESS_HEADER");
  if (setting === null) {
    return null;
  }
  const header = headerNameSchema.safeParse(setting);
  if (!header.success) {
    throw new Error(`VISITOR_ADDRESS_HEADER takes the name of one header, such as cf-connecting-ip, not ${setting}.`);
  }
  return header.data;
}
