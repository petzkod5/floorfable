import { z } from "zod";

import { idSchema } from "./id.ts";

const keptPictureSchema = z.object({ id: idSchema });
const builtInPictureSchema = z.object({ builtIn: z.enum(["sample-basement", "sample-main-floor", "sample-upstairs"]) });

export const pictureSchema = z.union([keptPictureSchema, builtInPictureSchema]);

export type BuiltInPicture = z.infer<typeof builtInPictureSchema>;
export type Picture = z.infer<typeof pictureSchema>;

export function addressOf(picture: Picture): string {
  return "id" in picture ? `/api/pictures/${picture.id}` : `/${picture.builtIn}.png`;
}

export function isSamePicture(first: Picture, second: Picture): boolean {
  return addressOf(first) === addressOf(second);
}
