export class JobLostError extends Error {
  constructor(jobId: string) {
    super(`Model job ${jobId} isn't yours any more: its lease ran out, it is finished, or its store was withdrawn.`);
    this.name = "JobLostError";
  }
}
