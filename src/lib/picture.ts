import { z } from "zod";

import { idSchema } from "./id.ts";
import { publicUrl } from "./public-url.ts";

const keptPictureSchema = z.object({ id: idSchema });
export const builtInPictureSchema = z.object({
  builtIn: z.enum([
    "sample-basement",
    "sample-main-floor",
    "sample-upstairs",
    "columbia-basement",
    "columbia-main-floor",
    "columbia-upstairs",
  ]),
});

const drawnHereSchema = z.object({ drawn: idSchema });

export const pictureSchema = z.union([keptPictureSchema, builtInPictureSchema, drawnHereSchema]);

export type BuiltInPicture = z.infer<typeof builtInPictureSchema>;
export type Picture = z.infer<typeof pictureSchema>;
export type DrawnHere = z.infer<typeof drawnHereSchema>;
export type PlanImage = Exclude<Picture, DrawnHere>;

export function isDrawnHere(picture: Picture): picture is DrawnHere {
  return "drawn" in picture;
}

export function keyOf(picture: Picture): string {
  return isDrawnHere(picture) ? `drawn:${picture.drawn}` : addressOf(picture);
}

export function addressOf(picture: PlanImage): string {
  return "id" in picture ? `/api/pictures/${picture.id}` : publicUrl(`/${picture.builtIn}.png`);
}

export function isSamePicture(first: Picture, second: Picture): boolean {
  return keyOf(first) === keyOf(second);
}
