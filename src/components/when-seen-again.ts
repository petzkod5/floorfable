export function whenSeenAgain(look: () => unknown, signal: AbortSignal): () => void {
  const lookIfSeen = (): void => {
    if (!document.hidden) {
      void look();
    }
  };
  document.addEventListener("visibilitychange", lookIfSeen, { signal });
  globalThis.addEventListener("focus", lookIfSeen, { signal });
  return lookIfSeen;
}
