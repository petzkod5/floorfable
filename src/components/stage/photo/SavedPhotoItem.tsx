import Image from "next/image";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { stayOnEscape } from "../../stay-on-escape.ts";
import { takeFocus } from "../../take-focus.ts";
import { useFocusHeir } from "../../use-focus-heir.ts";
import { photoFileName, photoName, placeName, whenTaken } from "./photo-name.ts";
import type { ShownPhoto } from "./use-saved-photos.ts";

type SavedPhotoItemProps = {
  photo: ShownPhoto;
  buttonId: string;
  heirId: string;
  onOpen: () => void;
  onDelete: () => void;
};

export function SavedPhotoItem({ photo, buttonId, heirId, onOpen, onDelete }: SavedPhotoItemProps): ReactNode {
  const item = useRef<HTMLLIElement>(null);
  useFocusHeir(item, `#${heirId}`);
  return (
    <li ref={item}>
      <button
        id={buttonId}
        type="button"
        className="photo-thumbnail"
        aria-label={`Show ${photoName(photo)}`}
        onClick={onOpen}
      >
        <Image src={photo.url} alt="" fill unoptimized />
      </button>
      <p>
        {placeName(photo)}
        <small>{whenTaken(photo)}</small>
      </p>
      <PhotoActions photo={photo} onDelete={onDelete} />
    </li>
  );
}

function PhotoActions({ photo, onDelete }: { photo: ShownPhoto; onDelete: () => void }): ReactNode {
  const [question, setQuestion] = useState<"unasked" | "asked" | "kept">("unasked");
  const name = photoName(photo);
  return question === "asked" ? (
    <div
      ref={stayOnEscape(() => setQuestion("kept"))}
      className="photo-actions"
      role="group"
      aria-label={`Delete ${name}?`}
    >
      <button type="button" className="quiet photo-danger" onClick={onDelete}>
        Delete
      </button>
      <button ref={takeFocus} type="button" className="quiet" onClick={() => setQuestion("kept")}>
        Keep
      </button>
    </div>
  ) : (
    <div className="photo-actions">
      <a className="quiet photo-main" href={photo.url} download={photoFileName(photo)} aria-label={`Download ${name}`}>
        Download
      </a>
      <button
        ref={question === "kept" ? takeFocus : null}
        type="button"
        className="quiet"
        aria-label={`Delete ${name}`}
        onClick={() => setQuestion("asked")}
      >
        Delete
      </button>
    </div>
  );
}
