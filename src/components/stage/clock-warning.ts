import { setConsoleFunction } from "three";

const OLD_CLOCK = "THREE.Clock: This module has been deprecated";

export function leaveOutClockWarning(): void {
  setConsoleFunction((type, message, ...details: unknown[]) => {
    if (!message.startsWith(OLD_CLOCK)) {
      console[type](message, ...details);
    }
  });
}
