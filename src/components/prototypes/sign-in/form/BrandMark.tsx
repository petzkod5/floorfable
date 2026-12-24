import type { ReactNode } from "react";

export function BrandMark({ size = 22 }: { size?: number }): ReactNode {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M8.5 18H2V2h16v16h-5M2 10.5h7V8M13 2v6.5h-1.5M18 12h-4.5" />
    </svg>
  );
}
