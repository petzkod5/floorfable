import { useSearchParams } from "next/navigation";

import type { SectionKey } from "./sections.ts";

const NAME = "page";

export function useSectionKey(): string | null {
  return useSearchParams().get(NAME);
}

export function openSection(key: SectionKey): void {
  if (new URLSearchParams(location.search).get(NAME) === key) {
    return;
  }
  history.pushState(null, "", `?${new URLSearchParams({ [NAME]: key }).toString()}`);
  scrollTo(0, 0);
}
