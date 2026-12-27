import { z } from "zod";

const backupListSchema = z.object({
  takenAt: z.iso.datetime({ offset: true }).transform((text) => new Date(text)),
  pictures: z.array(z.object({ key: z.uuid(), size: z.int().positive() })),
});

export type BackupList = z.infer<typeof backupListSchema>;
export type ListedPicture = BackupList["pictures"][number];

export const DUMP_FILE = "floorfable.dump";
export const LIST_FILE = "pictures.json";

export function parseList(content: Uint8Array): BackupList {
  const { success, data } = backupListSchema.safeParse(toJson(content));
  if (!success) {
    throw new Error("The list of pictures of a backup is damaged or incomplete.");
  }
  return data;
}

function toJson(content: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(content));
  } catch {
    return null;
  }
}
