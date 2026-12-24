import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const PHONE = "(max-aspect-ratio: 4/5)";

export function RoomFilm({ isPaused }: { isPaused: boolean }): ReactNode {
  const video = useRef<HTMLVideoElement>(null);
  const [isShowing, setIsShowing] = useState(false);

  useEffect(() => {
    const film = video.current;
    if (!film) {
      return;
    }
    const follow = (): void => {
      if (isPaused || document.hidden) {
        film.pause();
      } else {
        void playQuietly(film);
      }
    };
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => document.removeEventListener("visibilitychange", follow);
  }, [isPaused]);

  return (
    <video
      ref={video}
      data-showing={isShowing}
      muted
      playsInline
      loop
      preload="auto"
      tabIndex={-1}
      onPlaying={() => setIsShowing(true)}
    >
      <source media={PHONE} src="/sign-in/room-phone.webm" type="video/webm; codecs=av01.0.04M.10" />
      <source media={PHONE} src="/sign-in/room-phone.mp4" type="video/mp4" />
      <source src="/sign-in/room.webm" type="video/webm; codecs=av01.0.08M.10" />
      <source src="/sign-in/room.mp4" type="video/mp4" />
    </video>
  );
}

async function playQuietly(film: HTMLVideoElement): Promise<void> {
  try {
    await film.play();
  } catch {
    film.pause();
  }
}
