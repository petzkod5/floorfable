const KEY = "floorfable-signed-in-user";

export function announceSignedIn(userId: string | null): void {
  try {
    if (userId === null) {
      localStorage.removeItem(KEY);
    } else {
      localStorage.setItem(KEY, userId);
    }
  } catch (error) {
    console.warn("Other tabs can't be told who is signed in:", error);
  }
}

export function watchSignedIn(userId: string, onCheck: (isSignedIn: boolean) => void): () => void {
  announceSignedIn(userId);
  const canBeRead = readSignedIn() === userId;
  const controller = new AbortController();
  const { signal } = controller;
  const check = (): void => {
    if (canBeRead) {
      onCheck(readSignedIn() === userId);
    }
  };
  globalThis.addEventListener("storage", check, { signal });
  globalThis.addEventListener("pageshow", check, { signal });
  document.addEventListener("visibilitychange", check, { signal });
  return () => controller.abort();
}

function readSignedIn(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
