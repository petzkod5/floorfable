import { mayOpenPanel } from "../lib/access-rules.ts";
import type { User } from "../lib/user.ts";
import { NoLongerAdminError } from "./admin-change.ts";
import type { Admin } from "./admin-change.ts";
import type { SignedIn } from "./auth.ts";
import { noteSeen } from "./last-seen.ts";
import { fail, isFromAnotherSite } from "./requests.ts";
import { findSession } from "./signed-in-user.ts";

type Method = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";
type AdminHandler = (request: Request, admin: Admin) => Promise<Response>;
type Handler = (request: Request) => Promise<Response>;

const NOTHING_HERE =
  "There's nothing here. If this page has been open for a while, it may be from an older version of Floorfable. Reload it to go on.";

export async function findAdmin(headers: Headers): Promise<User | null> {
  const signedIn = await findAdminSession(headers);
  return signedIn?.user ?? null;
}

export function adminRoute(handlers: Partial<Record<Method, AdminHandler>>): Record<Method, Handler> {
  const answer =
    (method: Method): Handler =>
    async (request) => {
      const signedIn = isFromAnotherSite(request) ? null : await findAdminSession(request.headers);
      const handler = handlers[method];
      if (!signedIn || !handler) {
        return nothingHere();
      }
      const admin = { ...signedIn.user, sessionId: signedIn.sessionId };
      noteSeen(admin);
      return answerWhileAdmin(handler(request, admin));
    };
  return {
    GET: answer("GET"),
    HEAD: answer("HEAD"),
    POST: answer("POST"),
    PUT: answer("PUT"),
    PATCH: answer("PATCH"),
    DELETE: answer("DELETE"),
    OPTIONS: answer("OPTIONS"),
  };
}

async function findAdminSession(headers: Headers): Promise<SignedIn | null> {
  const signedIn = await findSession(headers);
  return signedIn && mayOpenPanel(signedIn.user.role) ? signedIn : null;
}

async function answerWhileAdmin(answer: Promise<Response>): Promise<Response> {
  try {
    return await answer;
  } catch (error) {
    if (error instanceof NoLongerAdminError) {
      return nothingHere();
    }
    throw error;
  }
}

function nothingHere(): Response {
  return fail(404, NOTHING_HERE);
}
