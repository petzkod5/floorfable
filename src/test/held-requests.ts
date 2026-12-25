import { PATCH as changeFable } from "../app/api/fables/[id]/route.ts";
import { POST as readPlan } from "../app/api/read-plan/route.ts";
import { readSample, withId } from "./fables.ts";
import { slowBody } from "./slow-body.ts";

type HeldRequest = { finish: () => Promise<number> };
type Visitor = { cookie: string };

export async function holdSave({ cookie }: Visitor, id: string): Promise<HeldRequest> {
  const changes = { revision: 1, saveId: crypto.randomUUID(), changes: { title: "Back again" } };
  return hold(JSON.stringify(changes), async (body) =>
    changeFable(requestWith({ method: "PATCH", headers: { cookie }, body }), withId(id)),
  );
}

export async function holdReading({ cookie }: Visitor): Promise<HeldRequest> {
  const form = new FormData();
  form.set("plan", new File([await readSample()], "plan.png", { type: "image/png" }));
  const upload = new Response(form);
  const headers = { cookie, "content-type": upload.headers.get("content-type") ?? "" };
  return hold(await upload.arrayBuffer(), async (body) => readPlan(requestWith({ method: "POST", headers, body })));
}

async function hold(content: BodyInit, send: (body: ReadableStream) => Promise<Response>): Promise<HeldRequest> {
  const { body, reading, arrive } = slowBody(content);
  const answer = send(body);
  await reading;
  return {
    finish: async () => {
      arrive();
      const { status } = await answer;
      return status;
    },
  };
}

function requestWith(init: RequestInit): Request {
  const slow = { ...init, duplex: "half" };
  return new Request("http://localhost/api", slow);
}
