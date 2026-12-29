import { AlbumIcon, CameraIcon, EyeOffIcon, RoomsIcon, SettingsIcon, SunIcon } from "../../Icons.tsx";
import { inHandOf } from "../../stage/hand/carrying.ts";
import { opening } from "./tool-parts.ts";
import type { ToolParts } from "./tool-parts.ts";
import type { Tool } from "./tool.ts";

type Looks = "rooms" | "sunlight" | "bare" | "settings";
type Pictures = "photo" | "album";

export function lookTools(parts: ToolParts): Record<Looks | Pictures, Tool> {
  const { homes, settings, arranging } = parts;
  const { furnishing } = settings;
  const isHandFull = homes.mode === "walk" && inHandOf(arranging) !== null;
  return {
    rooms: {
      label: "Rooms",
      detail: "Go to a room, and see how large they are",
      also: "list area size",
      shortcut: isHandFull ? null : "R",
      Icon: RoomsIcon,
      ...opening(parts, "rooms"),
    },
    sunlight: {
      label: "Sunlight",
      detail: "The city, the date and the time of day",
      also: "sun daylight night lamps time shadow",
      shortcut: null,
      Icon: SunIcon,
      ...opening(parts, "time"),
    },
    bare: {
      label: "Bare rooms",
      detail: "See the rooms without their furniture",
      also: "show hide furniture empty",
      shortcut: "F",
      Icon: EyeOffIcon,
      isOn: !furnishing.isFurnished,
      use: () => furnishing.changeFurnished(!furnishing.isFurnished),
    },
    ...pictureTools(parts),
    settings: {
      label: "Settings",
      detail: "Units, keys, graphics and connected apps",
      also: "feet meters metres quality privacy shortcuts mcp",
      shortcut: null,
      Icon: SettingsIcon,
      ...opening(parts, "settings"),
    },
  };
}

function pictureTools({ photo, graphics, panel, painting }: ToolParts): Record<Pictures, Tool> {
  const instead = (open: () => void) => (): void => {
    panel.close();
    painting.stopChoosing();
    open();
  };
  return {
    photo: {
      label: "Photo",
      detail: "Take a near-photographic picture of this view",
      also: "camera render picture",
      shortcut: "P",
      Icon: CameraIcon,
      needs3d: true,
      ...(graphics.isLoading && { isOff: true, whyOff: "Once the home is there" }),
      use: instead(photo.onTake),
    },
    album: {
      label: "Album",
      detail: "Your last 20 photos",
      also: "saved photos pictures",
      shortcut: null,
      Icon: AlbumIcon,
      use: instead(photo.onOpenAlbum),
    },
  };
}
