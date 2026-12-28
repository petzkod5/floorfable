import { checkAppleKey } from "./apple-keys.ts";
import { checkAuthAddress } from "./auth-address.ts";
import { readDesignLimits } from "./designs/design-limits.ts";
import { findAddress, findSetting } from "./env.ts";
import { findAppleKeys } from "./providers.ts";
import { checkSmtpSettings } from "./smtp-settings.ts";
import { readStorageSettings } from "./storage-settings.ts";
import { checkSuperAdmins } from "./super-admins.ts";
import { findVisitorAddress } from "./visitor-address.ts";

const SIGN_IN_SERVICES = [
  ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"],
  ["POCKET_ID_URL", "POCKET_ID_CLIENT_ID", "POCKET_ID_CLIENT_SECRET"],
  ["APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"],
];
const ADDRESSES = ["POCKET_ID_URL", "CATALOG_API_URL", "CATALOG_PICTURES_URL"];

export function checkSettings(): void {
  checkAuthAddress();
  checkSmtpSettings();
  checkSuperAdmins();
  findVisitorAddress();
  readStorageSettings();
  readDesignLimits();
  for (const names of SIGN_IN_SERVICES) {
    refusePartial(names);
  }
  for (const name of ADDRESSES) {
    findAddress(name);
  }
  const appleKeys = findAppleKeys();
  if (appleKeys) {
    checkAppleKey(appleKeys);
  }
}

function refusePartial(names: string[]): void {
  const missing = names.filter((name) => findSetting(name) === null);
  if (missing.length > 0 && missing.length < names.length) {
    const others = names.filter((name) => !missing.includes(name));
    throw new Error(`Set ${missing.join(", ")} too, or clear ${others.join(", ")}. See .env.example.`);
  }
}
