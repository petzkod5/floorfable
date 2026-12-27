const NUMBERED = /^(?<name>.*\S) \d+$/su;

export function freeName(wanted: string, taken: string[]): string {
  if (!taken.includes(wanted)) {
    return wanted;
  }
  const name = withoutNumber(wanted);
  let number = 2;
  while (taken.includes(`${name} ${number}`)) {
    number += 1;
  }
  return `${name} ${number}`;
}

export function withoutNumber(name: string): string {
  return NUMBERED.exec(name)?.groups?.["name"] ?? name;
}
