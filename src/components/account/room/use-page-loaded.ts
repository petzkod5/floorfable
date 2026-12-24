import { useEffect, useState } from "react";

export function usePageLoaded(): boolean {
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    const finish = (): void => setIsLoaded(true);
    if (document.readyState === "complete") {
      const request = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(request);
    }
    addEventListener("load", finish);
    return () => removeEventListener("load", finish);
  }, []);
  return isLoaded;
}
