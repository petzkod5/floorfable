export class ReviewRefusedError extends Error {
  constructor(text: string) {
    super(text);
    this.name = "ReviewRefusedError";
  }
}
