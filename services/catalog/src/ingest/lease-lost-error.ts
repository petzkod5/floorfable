export class LeaseLostError extends Error {
  constructor(sourceId: string) {
    super(`Lost the lease on ${sourceId}: another worker has it, or the store was switched off`);
    this.name = "LeaseLostError";
  }
}
