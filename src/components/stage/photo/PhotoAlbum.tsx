import Image from "next/image";
import type { ReactNode } from "react";

import { takeFocus } from "../../take-focus.ts";
import { MAX_PHOTOS } from "./photo-store.ts";
import { useSavedPhotos } from "./use-saved-photos.ts";
import type { ShownPhoto } from "./use-saved-photos.ts";

const WHEN = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export function PhotoAlbum({ onClose }: { onClose: () => void }): ReactNode {
  const { photos, problem, onDelete } = useSavedPhotos();
  return (
    <div className="photo-card photo-album">
      <h2>Saved photos</h2>
      <p>
        {photos?.length === 0
          ? "Finished photos are saved here."
          : `The last ${MAX_PHOTOS} are kept in this browser. Download any you want to keep for good.`}
      </p>
      {problem !== null && <p role="alert">{problem}</p>}
      <ul>
        {photos?.map((photo) => (
          <SavedPhotoItem key={photo.id} photo={photo} onDelete={onDelete} />
        ))}
      </ul>
      <div className="photo-actions">
        <button ref={takeFocus} type="button" onClick={onClose}>
          Back to the 3D view
        </button>
      </div>
    </div>
  );
}

type ItemProps = { photo: ShownPhoto; onDelete: (id: number) => void };

function SavedPhotoItem({ photo: { id, takenAt, url }, onDelete }: ItemProps): ReactNode {
  const when = WHEN.format(takenAt);
  return (
    <li>
      <div className="photo-thumbnail">
        <Image src={url} alt={`Photo from ${when}`} fill unoptimized />
      </div>
      <p>{when}</p>
      <div className="photo-actions">
        <a className="photo-main" href={url} download={`floorfable-photo-${id}.png`} aria-label={`Download ${when}`}>
          Download
        </a>
        <button type="button" aria-label={`Delete ${when}`} onClick={() => onDelete(id)}>
          Delete
        </button>
      </div>
    </li>
  );
}
