const LONGEST_SHORT_FORM = 3;

export function describeRoom(name: string): string {
  const isNumbered = /\d$/u.test(name);
  return isNumbered ? inLowerCase(name) : `the ${inLowerCase(name)}`;
}

export function inLowerCase(name: string): string {
  return name
    .split(" ")
    .map((word) => (word.length > LONGEST_SHORT_FORM || /[a-z]/u.test(word) ? word.toLowerCase() : word))
    .join(" ");
}
