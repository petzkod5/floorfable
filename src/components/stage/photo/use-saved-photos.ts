import { useEffect, useState } from "react";

import { deletePhoto, listPhotos } from "./photo-store.ts";
import type { SavedPhoto } from "./photo-store.ts";

export type ShownPhoto = { id: number; takenAt: number; url: string };
type Album = { photos: ShownPhoto[] | null; problem: string | null; onDelete: (id: number) => void };

const NOT_OPENED = "This browser couldn't open your saved photos.";
const NOT_DELETED = "That photo couldn't be deleted. Try again.";

export function useSavedPhotos(): Album {
  const [photos, setPhotos] = useState<ShownPhoto[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const urls: string[] = [];
    let isOpen = true;
    function show(saved: SavedPhoto[]): void {
      if (isOpen) {
        const shown = saved.map(({ id, takenAt, picture }) => ({ id, takenAt, url: URL.createObjectURL(picture) }));
        urls.push(...shown.map(({ url }) => url));
        setPhotos(shown);
      }
    }
    async function load(): Promise<void> {
      try {
        show(await listPhotos());
      } catch (error) {
        console.error(error);
        setProblem(NOT_OPENED);
      }
    }
    void load();
    return () => {
      isOpen = false;
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  async function remove(id: number): Promise<void> {
    try {
      await deletePhoto(id);
      setPhotos((now) => now && now.filter((photo) => photo.id !== id));
      setProblem(null);
    } catch (error) {
      console.error(error);
      setProblem(NOT_DELETED);
    }
  }

  function onDelete(id: number): void {
    void remove(id);
  }

  return { photos, problem, onDelete };
}
