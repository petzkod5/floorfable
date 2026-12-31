export class GeneratorDownError extends Error {
  constructor(text: string, cause?: unknown) {
    super(text, { cause });
    this.name = "GeneratorDownError";
  }
}
