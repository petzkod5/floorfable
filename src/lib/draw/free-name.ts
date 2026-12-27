const NUMBERED = /^(?<name>.*\S) \d+$/su;

export function freeName(wanted: string, taken: string[]): string {
  if (!taken.includes(wanted)) {
    return wanted;
  }
  const name = NUMBERED.exec(wanted)?.groups?.["name"] ?? wanted;
  let number = 2;
  while (taken.includes(`${name} ${number}`)) {
    number += 1;
  }
  return `${name} ${number}`;
}
