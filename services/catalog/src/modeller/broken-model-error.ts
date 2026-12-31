export class BrokenModelError extends Error {
  constructor(text: string) {
    super(text);
    this.name = "BrokenModelError";
  }
}
