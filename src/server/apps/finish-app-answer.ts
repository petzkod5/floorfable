import { runInBackground } from "../background.ts";
import { tidyApps } from "./tidy-apps.ts";

const AUTHORIZE = "/api/auth/oauth2/authorize";
const HANDS_OUT_TOKENS = new Set(["/api/auth/oauth2/register", "/api/auth/oauth2/token"]);
const SIGN_IN_PROBLEM = "/login?error=";
const CONNECT_PROBLEM = "/connect?error=";

export function finishAppAnswer(pathname: string, answer: Response): Response {
  if (HANDS_OUT_TOKENS.has(pathname)) {
    runInBackground(tidyApps);
  }
  const location = answer.headers.get("location");
  if (pathname !== AUTHORIZE || location?.startsWith(SIGN_IN_PROBLEM) !== true) {
    return answer;
  }
  const headers = new Headers(answer.headers);
  headers.set("location", location.replace(SIGN_IN_PROBLEM, CONNECT_PROBLEM));
  return new Response(null, { status: answer.status, headers });
}
