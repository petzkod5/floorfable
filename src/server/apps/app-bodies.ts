import { APIError } from "better-auth/api";
import { z } from "zod";

import { MAX_APP_NAME } from "../../lib/connected-apps.ts";
import { hasNull } from "../../lib/has-null.ts";
import { SECRET_KINDS } from "./app-sign-in.ts";

type Call = { path: string; body?: unknown };

export const REGISTER = "/oauth2/register";
export const TOKEN = "/oauth2/token";
export const APP_PATHS = [REGISTER, TOKEN, "/oauth2/authorize", "/oauth2/consent", "/oauth2/revoke"];

const MOST_REDIRECTS = 10;
const LONGEST_REDIRECT = 1000;
const LONGEST_TEXT = 2000;

const text = z
  .string()
  .max(LONGEST_TEXT)
  .refine((value) => value.isWellFormed() && !hasNull(value));
const notTaken = z.undefined({ error: "isn't supported" }).optional();
const anythingShort = z.union([text, z.number(), z.boolean(), z.array(text).max(MOST_REDIRECTS)]);
const withoutAssertion = z.object({ client_assertion: notTaken, client_assertion_type: notTaken }).catchall(text);

const BODIES = new Map<string, z.ZodType>([
  [
    REGISTER,
    z
      .object({
        redirect_uris: z.array(text.max(LONGEST_REDIRECT)).min(1).max(MOST_REDIRECTS),
        client_name: text.max(MAX_APP_NAME).optional(),
        token_endpoint_auth_method: z.enum(SECRET_KINDS).optional(),
        jwks: notTaken,
        jwks_uri: notTaken,
        backchannel_logout_uri: notTaken,
        software_statement: notTaken,
        resources: notTaken,
      })
      .catchall(anythingShort),
  ],
  [TOKEN, withoutAssertion.extend({ resource: z.union([text, z.array(text).max(MOST_REDIRECTS)]).optional() })],
  ["/oauth2/revoke", withoutAssertion],
  [
    "/oauth2/consent",
    z.strictObject({ accept: z.boolean(), scope: text.optional(), oauth_query: z.string().min(1).refine(isClean) }),
  ],
]);

export function refuseUnexpectedApp({ path, body }: Call): void {
  const issue = BODIES.get(path)?.safeParse(body).error?.issues[0];
  if (issue) {
    throw new APIError("BAD_REQUEST", {
      error: path === REGISTER ? "invalid_client_metadata" : "invalid_request",
      error_description: `${issue.path.join(".") || "The request"}: ${issue.message}`,
    });
  }
}

function isClean(value: string): boolean {
  return value.isWellFormed() && !hasNull(value);
}
