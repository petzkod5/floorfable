import type { ReactNode } from "react";

import type { Notice } from "./use-notice.ts";

export function NoticeLine({ notice }: { notice: Notice | null }): ReactNode {
  return (
    <div className="notice" role="status">
      {notice && <p key={notice.count}>{notice.text}</p>}
    </div>
  );
}
