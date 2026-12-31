export class RefusedModelError extends Error {
  constructor(text: string) {
    super(text);
    this.name = "RefusedModelError";
  }
}
