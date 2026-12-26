import type { ReactNode } from "react";

export function Icon({ children }: { children: ReactNode }): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1.25em"
      height="1.25em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function EyeIcon(): ReactNode {
  return (
    <Icon>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </Icon>
  );
}

export function EyeOffIcon(): ReactNode {
  return (
    <Icon>
      <path d="M10.2 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.5 7.2A16 16 0 0 0 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M4 4l16 16" />
    </Icon>
  );
}

export function AlertIcon(): ReactNode {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.4v.1" />
    </Icon>
  );
}

export function CameraIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 7.5h4l2-3h5l2 3h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.25" />
    </Icon>
  );
}

export function AlbumIcon(): ReactNode {
  return (
    <Icon>
      <rect x="3" y="7" width="15" height="13" rx="1.5" />
      <path d="M7 4h12.5A1.5 1.5 0 0 1 21 5.5V16M3.5 17l4-4 3 3 2.5-2.5 4.5 4.5" />
    </Icon>
  );
}

export function PaintIcon(): ReactNode {
  return (
    <Icon>
      <rect x="4" y="3.5" width="13.5" height="6" rx="1.5" />
      <path d="M17.5 6.5H20v5.5h-8v3" />
      <rect x="10.25" y="15" width="3.5" height="6" rx="1" />
    </Icon>
  );
}

export function SettingsIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4 7h9M18 7h2M4 17h2M11 17h9" />
      <circle cx="15.5" cy="7" r="2.5" />
      <circle cx="8.5" cy="17" r="2.5" />
    </Icon>
  );
}

export function ChevronIcon(): ReactNode {
  return (
    <Icon>
      <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
    </Icon>
  );
}

export function EnlargeIcon(): ReactNode {
  return (
    <Icon>
      <path d="M14 4.5h5.5V10M19.5 4.5l-6 6M10 19.5H4.5V14M4.5 19.5l6-6" />
    </Icon>
  );
}

export function ModelIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </Icon>
  );
}

export function WalkIcon(): ReactNode {
  return (
    <Icon>
      <circle cx="12" cy="4.25" r="1.9" />
      <path d="M12 8.6v6M12 14.6 8.8 21.4M12 14.6l3.2 6.8M7.9 12.2 12 8.7l4.1 3.5" />
    </Icon>
  );
}

export function FurnitureIcon(): ReactNode {
  return (
    <Icon>
      <path d="M5.5 10.6V7.8a2.4 2.4 0 0 1 2.4-2.4h8.2a2.4 2.4 0 0 1 2.4 2.4v2.8" />
      <path d="M3.5 11.4a1.8 1.8 0 0 1 3.6 0v2.4h9.8v-2.4a1.8 1.8 0 0 1 3.6 0v6.1h-17ZM6 17.5v1.9M18 17.5v1.9" />
    </Icon>
  );
}

export function UndoIcon(): ReactNode {
  return (
    <Icon>
      <path d="M8.5 5 4.5 9l4 4M4.5 9h9.75a5.25 5.25 0 0 1 0 10.5H10" />
    </Icon>
  );
}

export function RedoIcon(): ReactNode {
  return (
    <Icon>
      <path d="m15.5 5 4 4-4 4M19.5 9H9.75a5.25 5.25 0 0 0 0 10.5H14" />
    </Icon>
  );
}

export function TurnLeftIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4.5 4.5v5h5M5 9.5a7.75 7.75 0 1 1-.6 5" />
    </Icon>
  );
}

export function TurnRightIcon(): ReactNode {
  return (
    <Icon>
      <path d="M19.5 4.5v5h-5M19 9.5a7.75 7.75 0 1 0 .6 5" />
    </Icon>
  );
}

export function SwapIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4 8.5h15.5M15.5 4.5l4 4-4 4M20 15.5H4.5M8.5 11.5l-4 4 4 4" />
    </Icon>
  );
}

export function DuplicateIcon(): ReactNode {
  return (
    <Icon>
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" />
      <path d="M15.5 5.25A1.75 1.75 0 0 0 13.75 4h-8A1.75 1.75 0 0 0 4 5.75v8c0 .8.5 1.5 1.25 1.75" />
    </Icon>
  );
}

export function AddIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function RemoveIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4.5 6.75h15M9.25 6.75V4.5h5.5v2.25M6.5 6.75l.75 12.75h9.5l.75-12.75M10.25 10.5v5.25M13.75 10.5v5.25" />
    </Icon>
  );
}

export function RoomsIcon(): ReactNode {
  return (
    <Icon>
      <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
    </Icon>
  );
}

export function SunIcon(): ReactNode {
  return (
    <Icon>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </Icon>
  );
}

export function FablesIcon(): ReactNode {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M12 4v8m0 0h8m-8 0v3m-8-3h4" />
    </Icon>
  );
}

export function CloseIcon(): ReactNode {
  return (
    <Icon>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </Icon>
  );
}

export function UploadIcon(): ReactNode {
  return (
    <Icon>
      <path d="M12 15.5V4.5M7.5 8.5l4.5-4 4.5 4M4.5 15.5v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2" />
    </Icon>
  );
}

export function FloorsIcon(): ReactNode {
  return (
    <Icon>
      <path d="m12 3.5 8.5 4.5L12 12.5 3.5 8 12 3.5ZM3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />
    </Icon>
  );
}

export function PlanIcon(): ReactNode {
  return (
    <Icon>
      <path d="M13 19.5h6.5v-15h-15v15H8M12 4.5v7h3M4.5 13H8" />
    </Icon>
  );
}

export function RoofIcon(): ReactNode {
  return (
    <Icon>
      <path d="m3 12.5 9-7.5 9 7.5M6 10.5v8.5h12v-8.5" />
    </Icon>
  );
}

export function LogoMark({ size = 32 }: { size?: number }): ReactNode {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <g fill="none" stroke="var(--ink-dark)" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter">
        <path d="M10 23.5H7.5v-15h17v15H15" />
        <path d="M17 8.5v7h7.5" />
      </g>
      <path
        d="M10 23.5v-5M10 18.5a5 5 0 0 1 5 5"
        fill="none"
        stroke="var(--ink-dark)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
