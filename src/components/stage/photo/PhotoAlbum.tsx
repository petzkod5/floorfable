import { useState } from "react";
import type { ReactNode } from "react";

import { takeFocus } from "../../take-focus.ts";
import { LargePhoto } from "./LargePhoto.tsx";
import { MAX_PHOTOS } from "./photo-store.ts";
import { SavedPhotoItem } from "./SavedPhotoItem.tsx";
import { useSavedPhotos } from "./use-saved-photos.ts";
import type { ShownPhoto } from "./use-saved-photos.ts";

const CLOSE_ID = "close-photo-album";

export function PhotoAlbum({ ownerId, onClose }: { ownerId: string; onClose: () => void }): ReactNode {
  const { photos, problem, onDelete } = useSavedPhotos(ownerId);
  const [large, setLarge] = useState<ShownPhoto | null>(null);
  return (
    <div className="panel photo-card photo-album">
      <h2>Saved photos</h2>
      <p>
        {photos?.length === 0
          ? "Finished photos are saved here."
          : `Your last ${MAX_PHOTOS} are kept in this browser. Download any you want to keep for good.`}
      </p>
      {problem !== null && <p role="alert">{problem}</p>}
      <ul>
        {photos?.map((photo, index) => (
          <SavedPhotoItem
            key={photo.id}
            photo={photo}
            heirId={buttonIdOf(photos[index + 1])}
            buttonId={buttonIdOf(photo)}
            onOpen={() => setLarge(photo)}
            onDelete={() => onDelete(photo.id)}
          />
        ))}
      </ul>
      <div className="photo-actions">
        <button ref={takeFocus} id={CLOSE_ID} type="button" className="quiet" onClick={onClose}>
          Back to the 3D view
        </button>
      </div>
      {large && <LargePhoto photo={large} onClose={() => setLarge(null)} />}
    </div>
  );
}

function buttonIdOf(photo: ShownPhoto | undefined): string {
  return photo ? `saved-photo-${photo.id}` : CLOSE_ID;
}
