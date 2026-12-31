export class BadDraftError extends Error {
  constructor(text: string) {
    super(text);
    this.name = "BadDraftError";
  }
}
