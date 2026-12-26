import { refuseBody } from "../../../server/capped-body.ts";
import { requireUserOnThisSite } from "../../../server/requests.ts";
import { takeUpload } from "../../../server/take-upload.ts";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  const answer = user instanceof Response ? user : await takeUpload(user, request);
  return answer.ok || !request.body ? answer : refuseBody(answer, request.body);
}
