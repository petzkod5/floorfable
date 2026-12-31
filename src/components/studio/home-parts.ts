import type { HomeMenuControl } from "./menu/use-home-menu.ts";
import type { Saving } from "./saving/use-saving.ts";
import type { FableOpener } from "./use-fable-opener.ts";
import type { Homes } from "./use-homes.ts";

export type HomeParts = { homes: Homes; saving: Saving; opener: FableOpener; menu: HomeMenuControl };
