import Image from "next/image";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { photoFileName, photoName, placeName, whenTaken } from "./photo-name.ts";
import type { ShownPhoto } from "./use-saved-photos.ts";

export function LargePhoto({ photo, onClose }: { photo: ShownPhoto; onClose: () => void }): ReactNode {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const name = photoName(photo);
  return (
    <dialog ref={dialog} className="large-photo" aria-label={name} onClose={onClose}>
      <div className="large-photo-frame">
        <Image src={photo.url} alt={name} fill unoptimized />
      </div>
      <footer>
        <p>
          {placeName(photo)}
          <small>{whenTaken(photo)}</small>
        </p>
        <div className="photo-actions">
          <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
            Back to your photos
          </button>
          <a className="quiet photo-main" href={photo.url} download={photoFileName(photo)}>
            Download
          </a>
        </div>
      </footer>
    </dialog>
  );
}
