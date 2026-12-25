import { AppError } from "../app-error.ts";
import { loadInviteLink } from "./admin-api.ts";

export async function copyInviteLink(id: string): Promise<void> {
  const link = loadInviteLink(id);
  try {
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": asText(link) })]);
  } catch (error) {
    throw new AppError(`Your browser didn't allow copying. This is the link: ${await link}`, { cause: error });
  }
}

async function asText(link: Promise<string>): Promise<Blob> {
  return new Blob([await link], { type: "text/plain" });
}
