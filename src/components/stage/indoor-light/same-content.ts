type Numbers = Float32Array | Uint16Array;

export function hasSameContent(one: unknown, other: unknown): boolean {
  if (isNumbers(one) && isNumbers(other)) {
    return one.constructor === other.constructor && hasSameNumbers(one, other);
  }
  if (Array.isArray(one) && Array.isArray(other)) {
    return one.length === other.length && one.every((item, index) => hasSameContent(item, other[index]));
  }
  if (isPlain(one) && isPlain(other)) {
    const parts = Object.entries(one);
    return (
      parts.length === Object.keys(other).length &&
      parts.every(([name, part]) => Object.hasOwn(other, name) && hasSameContent(part, other[name]))
    );
  }
  return Object.is(one, other);
}

function isNumbers(thing: unknown): thing is Numbers {
  return thing instanceof Float32Array || thing instanceof Uint16Array;
}

function isPlain(thing: unknown): thing is Record<string, unknown> {
  return typeof thing === "object" && thing !== null && Object.getPrototypeOf(thing) === Object.prototype;
}

function hasSameNumbers(one: Numbers, other: Numbers): boolean {
  return one.length === other.length && one.every((number, index) => Object.is(number, other[index]));
}
