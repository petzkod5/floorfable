import type { ReactNode } from "react";

export function LookRow({ label, children }: { label: string; children?: ReactNode }): ReactNode {
  return (
    <div className="cabinet-row">
      <span aria-hidden="true">{label}</span>
      {children}
    </div>
  );
}
