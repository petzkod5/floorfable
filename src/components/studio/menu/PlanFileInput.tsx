import type { ReactNode, Ref } from "react";

type PlanFileInputProps = { ref: Ref<HTMLInputElement>; onFile: (file: File) => void };

export function PlanFileInput({ ref, onFile }: PlanFileInputProps): ReactNode {
  return (
    <input
      ref={ref}
      type="file"
      accept="application/pdf,image/png,image/jpeg,image/webp,image/gif"
      aria-label="Floor plan file"
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) {
          onFile(file);
        }
      }}
    />
  );
}
