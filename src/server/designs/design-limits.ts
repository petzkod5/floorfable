import { findSetting } from "../env.ts";

const USUAL_DESIGNS_A_DAY = "10";
const USUAL_DOLLARS = "0.50";

export function readDesignLimits(): { designsPerDay: number; dollarsPerDesign: number } {
  const designsPerDay = Number(findSetting("DESIGNS_PER_DAY") ?? USUAL_DESIGNS_A_DAY);
  const dollarsPerDesign = Number(findSetting("DESIGN_MAX_USD") ?? USUAL_DOLLARS);
  if (!Number.isSafeInteger(designsPerDay) || designsPerDay < 0) {
    throw new Error("DESIGNS_PER_DAY takes a whole number from 0.");
  }
  if (!Number.isFinite(dollarsPerDesign) || dollarsPerDesign <= 0) {
    throw new Error("DESIGN_MAX_USD takes a number above 0, such as 0.50.");
  }
  return { designsPerDay, dollarsPerDesign };
}
