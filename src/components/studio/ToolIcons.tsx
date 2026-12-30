import type { ReactNode } from "react";

import { Icon } from "../Icons.tsx";

export function SelectIcon(): ReactNode {
  return (
    <Icon>
      <path d="m5.5 4 13 7.5-5.75 1.6-2.9 5.4Z" />
    </Icon>
  );
}

export function EditRoomsIcon(): ReactNode {
  return (
    <Icon>
      <path d="M5 5h14v14H5z" />
      <path d="M3.25 3.25h3.5v3.5h-3.5zM17.25 3.25h3.5v3.5h-3.5zM3.25 17.25h3.5v3.5h-3.5zM17.25 17.25h3.5v3.5h-3.5z" />
    </Icon>
  );
}

export function FlooringIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4 5h16v14H4zM4 9.67h16M4 14.33h16M10 5v4.67M15 9.67v4.66M8 14.33V19" />
    </Icon>
  );
}

export function RoomIcon(): ReactNode {
  return (
    <Icon>
      <path d="M13 19.5H4.5v-15h15V13M17.5 15.5v5M15 18h5" />
    </Icon>
  );
}

export function WallIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 6h17v12h-17zM3.5 12h17M9 6v6M15 6v6M6.5 12v6M12 12v6M17.5 12v6" />
    </Icon>
  );
}

export function DivideIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4.5 4.5h15v15h-15z" />
      <path d="M12 4.5v15" strokeDasharray="2.5 2.75" />
    </Icon>
  );
}

export function DoorIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 19.5H6M18 19.5h2.5M6 19.5V7.5a12 12 0 0 1 12 12" />
    </Icon>
  );
}

export function WindowIcon(): ReactNode {
  return (
    <Icon>
      <path d="M5 4.5h14v15H5zM12 4.5v15M5 12h14" />
    </Icon>
  );
}

export function PassageIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 12h4M16.5 12h4M7.5 9v6M16.5 9v6" />
      <path d="M10.5 12h.01M13.5 12h.01" strokeWidth="2.25" />
    </Icon>
  );
}

export function FillInIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 9h17v6h-17zM8 15l3-6M13 15l3-6" />
    </Icon>
  );
}

export function StairsIcon(): ReactNode {
  return (
    <Icon>
      <path d="M3.5 19.5h4.25v-4H12v-4h4.25v-4h4.25" />
    </Icon>
  );
}

export function CabinetIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4 5h16v14H4zM12 5v14M9.5 11v2.5M14.5 11v2.5M3 5h18" />
    </Icon>
  );
}

export function ApplianceIcon(): ReactNode {
  return (
    <Icon>
      <path d="M6.5 3.5h11v17h-11zM6.5 9.5h11M9.25 5.75v1.5M9.25 12v3.5" />
    </Icon>
  );
}

export function BathroomIcon(): ReactNode {
  return (
    <Icon>
      <path d="M5 20.5V6.75a3.25 3.25 0 0 1 6.5 0V8M8 11a3.5 3.5 0 0 1 7 0zM8.5 14v1.5M11.5 14v1.5M14.5 14v1.5M8.5 18v1.5M11.5 18v1.5M14.5 18v1.5" />
    </Icon>
  );
}

export function StoreIcon(): ReactNode {
  return (
    <Icon>
      <path d="M5 10v9.5h14V10M4 9.5 5.5 4.5h13L20 9.5M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0M10 19.5V15h4v4.5" />
    </Icon>
  );
}

export function PanelIcon(): ReactNode {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <path d="M10.5 4v16M6.75 8h1M6.75 11.5h1M6.75 15h1" />
    </Icon>
  );
}

export function GripIcon(): ReactNode {
  return (
    <Icon>
      <path d="M8 9.5h.01M12 9.5h.01M16 9.5h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01" strokeWidth="2.5" />
    </Icon>
  );
}

export function NamesIcon(): ReactNode {
  return (
    <Icon>
      <path d="M4.5 6.5v-2h10v2M9.5 4.5v13M7.5 17.5h4M14.5 12.5V11h6v1.5M17.5 11v8.5M16.25 19.5h2.5" />
    </Icon>
  );
}

export function SearchIcon(): ReactNode {
  return (
    <Icon>
      <circle cx="10.75" cy="10.75" r="6.25" />
      <path d="m15.5 15.5 4.5 4.5" />
    </Icon>
  );
}
