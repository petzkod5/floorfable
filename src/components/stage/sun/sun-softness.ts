import { uniform } from "three/tsl";

export const isSunSoft = uniform(true);
export const sunSample = uniform(0);

export function blurSun({ isSoft, sample = 0 }: { isSoft: boolean; sample?: number }): void {
  isSunSoft.value = isSoft;
  sunSample.value = sample;
}
