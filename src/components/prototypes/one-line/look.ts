import type { Coat } from "../../../lib/plan/paint/coats.ts";
import type { SunSettings } from "../../../lib/sun.ts";
import type { Prototype } from "../shared/use-prototype.ts";

export type Look = Partial<{
  coats: Coat[];
  sun: SunSettings;
  isSunny: boolean;
  isFurnished: boolean;
  isPlan: boolean;
}>;

export function previewed(prototype: Prototype, look: Look): Prototype {
  const { coats, sun, isSunny, isFurnished, decorating } = prototype;
  const shown = { coats, sun, isSunny, isFurnished, ...look };
  return { ...prototype, ...shown, decorating: { ...decorating, coats: shown.coats } };
}

export function keep(prototype: Prototype, { coats, sun, isSunny, isFurnished }: Look): void {
  if (coats) {
    prototype.setCoats(coats);
  }
  if (sun) {
    prototype.changeSun(() => sun);
  }
  if (isSunny !== undefined) {
    prototype.setSunny(isSunny);
  }
  if (isFurnished !== undefined) {
    prototype.setFurnished(isFurnished);
  }
}
