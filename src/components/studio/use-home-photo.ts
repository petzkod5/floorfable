import { useSession } from "../account/use-session.ts";
import { usePhoto } from "../stage/photo/use-photo.ts";
import type { Photo } from "../stage/photo/use-photo.ts";
import { photoSubject } from "./photo-subject.ts";
import { roofsOver } from "./roofs-over.ts";
import type { Homes } from "./use-homes.ts";

export function useHomePhoto(homes: Homes, stay: () => void): Photo {
  const { userId } = useSession();
  const photo = usePhoto(
    () => roofsOver(homes),
    () => photoSubject(homes, userId),
  );
  return {
    ...photo,
    onTake: () => {
      stay();
      photo.onTake();
    },
  };
}
