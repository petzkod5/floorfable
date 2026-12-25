import { mayOpenPanel } from "../lib/access-rules.ts";
import type { User } from "../lib/user.ts";
import { fail, isFromAnotherSite } from "./requests.ts";
import { findUser } from "./signed-in-user.ts";

type Method = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";
type AdminHandler = (request: Request, admin: User) => Promise<Response>;
type Handler = (request: Request) => Promise<Response>;

export async function findAdmin(headers: Headers): Promise<User | null> {
  const user = await findUser(headers);
  return user && mayOpenPanel(user.role) ? user : null;
}

export function adminRoute(handlers: Partial<Record<Method, AdminHandler>>): Record<Method, Handler> {
  const answer =
    (method: Method): Handler =>
    async (request) => {
      const admin = isFromAnotherSite(request) ? null : await findAdmin(request.headers);
      const handler = handlers[method];
      return admin && handler ? handler(request, admin) : nothingHere();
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

function nothingHere(): Response {
  return fail(404, "There's nothing here.");
}
