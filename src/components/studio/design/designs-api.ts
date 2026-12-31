import { designStateSchema } from "../../../lib/design/design.ts";
import type { DesignState, NewDesign } from "../../../lib/design/design.ts";
import { tasteProfileSchema } from "../../../lib/design/taste.ts";
import type { TasteProfile } from "../../../lib/design/taste.ts";
import { OWNER_HEADER } from "../../../lib/fable.ts";
import { request } from "../../request.ts";

type Asker = { ownerId: string; signal?: AbortSignal };

const LONGEST_ANSWER_MS = 30_000;
const AS_JSON = { "content-type": "application/json" };

export async function requestTaste(fableId: string, asker: Asker): Promise<TasteProfile> {
  return tasteProfileSchema.parse(await ask(tasteOf(fableId), asker));
}

export async function saveTaste(fableId: string, profile: TasteProfile, asker: Asker): Promise<void> {
  const body = JSON.stringify(profile);
  await ask(tasteOf(fableId), asker, { method: "PUT", body, keepalive: true });
}

export async function startDesign(design: NewDesign, asker: Asker): Promise<void> {
  await ask("/api/designs", asker, { method: "POST", body: JSON.stringify(design) });
}

export async function requestDesign(id: string, asker: Asker): Promise<DesignState> {
  return designStateSchema.parse(await ask(`/api/designs/${id}`, asker));
}

export async function leaveDesign(id: string, asker: Asker): Promise<void> {
  await ask(`/api/designs/${id}`, asker, { method: "DELETE", keepalive: true });
}

function tasteOf(fableId: string): string {
  return `/api/fables/${fableId}/taste`;
}

async function ask(address: string, { ownerId, signal }: Asker, init: RequestInit = {}): Promise<unknown> {
  const tooLong = AbortSignal.timeout(LONGEST_ANSWER_MS);
  return request(address, {
    ...init,
    headers: { ...(init.body === undefined ? {} : AS_JSON), [OWNER_HEADER]: ownerId },
    signal: signal ? AbortSignal.any([signal, tooLong]) : tooLong,
  });
}
