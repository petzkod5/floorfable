import { idSchema } from "../../lib/id.ts";
import type { SignedInUser } from "../people.ts";
import { requireUserOnThisSite } from "../requests.ts";
import type { Refusal } from "./change-message.ts";
import { failNoMessage, refuseChange, replyWithMessage } from "./replies.ts";

export type Context = { params: Promise<{ id: string }> };
type Change = (user: SignedInUser, id: string) => Promise<"changed" | Refusal | Response>;

export async function knownId(params: Context["params"]): Promise<string | null> {
  const { id } = await params;
  return idSchema.safeParse(id).data ?? null;
}

export async function replyToChange(request: Request, { params }: Context, change: Change): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  if (id === null) {
    return failNoMessage();
  }
  const outcome = await change(user, id);
  if (outcome instanceof Response) {
    return outcome;
  }
  return outcome === "changed" ? replyWithMessage(user.id, id) : refuseChange(outcome);
}
