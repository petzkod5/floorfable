import { STYLES } from "../../../lib/design/taste.ts";
import type { Style, Taste } from "../../../lib/design/taste.ts";
import { formatPrice } from "../../../lib/store-furniture.ts";
import type { TasteState } from "./taste-desk.ts";

const SAVING: Record<TasteState["status"], string> = {
  loading: "",
  failed: "",
  saved: "Answers saved",
  saving: "Saving",
  unsaved: "Not saved, trying again",
  refused: "Your answers can't be saved as they are.",
  gone: "Your answers aren't saved. This Fable was deleted in another tab or on another device.",
};

export function describeSaving({ status, why }: TasteState): string {
  return why === null ? SAVING[status] : `${SAVING[status]} ${why}`;
}

export function inWords(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function nameStyle(style: Style): string {
  return style === "mid-century" ? "Mid-century modern" : inWords(style);
}

export function summarize({ styles, colors, materials, budget }: Taste): string {
  const liked = STYLES.filter((style) => styles[style] === "like").map((style) => nameStyle(style));
  const parts = [
    listed("Styles", liked),
    listed("Colors", colors),
    listed("Materials", materials),
    budget && `Budget: ${formatPrice({ price: budget.amount, currency: budget.currency })}`,
  ].filter((part) => part !== null);
  return parts.length > 0 ? `${parts.join(". ")}.` : "You answered some of the questions.";
}

function listed(title: string, chosen: readonly string[]): string | null {
  return chosen.length > 0 ? `${title}: ${chosen.join(", ")}` : null;
}
