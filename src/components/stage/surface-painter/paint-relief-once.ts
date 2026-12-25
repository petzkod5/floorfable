import type { PaintRelief } from "../relief/furniture-relief.ts";
import { reliefSchema } from "./messages.ts";
import { paintOnce } from "./paint-once.ts";

export const paintReliefOnce: PaintRelief = paintOnce(reliefSchema);
