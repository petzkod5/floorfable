import { useCallback, useEffect, useState } from "react";

export type Notice = { text: string; count: number };
export type Notices = { notice: Notice | null; say: (text: string) => void };

const SHOWN_FOR = 5000;

export function useNotice(): Notices {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [notice]);

  const say = useCallback((text: string) => setNotice((now) => ({ text, count: (now?.count ?? 0) + 1 })), []);
  return { notice, say };
}
