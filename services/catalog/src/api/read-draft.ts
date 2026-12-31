import { draftDetailsSchema } from "../model-contract.ts";
import type { DraftFiles } from "../models/check-files.ts";
import type { Draft } from "../models/save-draft.ts";
import { ApiError } from "./api-error.ts";
import { parseBody } from "./parse-body.ts";

export async function readDraft(request: Request): Promise<{ token: string; draft: Draft }> {
  const form = await readForm(request);
  const details = form.get("details");
  if (typeof details !== "string") {
    throw new ApiError(400, 'Send the "details" as JSON text.');
  }
  const { token, ...facts } = parseBody(details, draftDetailsSchema);
  const files = await readFiles(form);
  if (files === null && facts.problems.length === 0) {
    throw new ApiError(400, "Send the files, or say which problems kept you from making them.");
  }
  return { token, draft: { ...facts, files } };
}

async function readForm(request: Request): Promise<FormData> {
  try {
    return await request.formData();
  } catch {
    throw new ApiError(400, "Send the result as multipart/form-data.");
  }
}

async function readFiles(form: FormData): Promise<DraftFiles | null> {
  const [shape, texture] = [form.get("shape"), form.get("texture")];
  if (shape === null && texture === null) {
    return null;
  }
  if (!(shape instanceof File) || !(texture instanceof File)) {
    throw new ApiError(400, 'Send both files, "shape" and "texture", or neither.');
  }
  return { shape: Buffer.from(await shape.arrayBuffer()), texture: Buffer.from(await texture.arrayBuffer()) };
}
