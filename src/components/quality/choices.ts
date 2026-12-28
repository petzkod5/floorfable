import { FOCUS_LEVELS, OCCLUSION_LEVELS, QUALITY_LEVELS } from "../../lib/quality.ts";
import { Listeners } from "../listeners.ts";
import { SavedChoice } from "./saved-choice.ts";

export const qualityChoice = new SavedChoice("floorfable.quality", QUALITY_LEVELS);
export const occlusionChoice = new SavedChoice("floorfable.ambient-occlusion", OCCLUSION_LEVELS);
export const focusChoice = new SavedChoice("floorfable.depth-of-field", FOCUS_LEVELS);

export const { subscribe, tell: announce } = new Listeners();
