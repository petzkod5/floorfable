const RESTS_AFTER = 120;

export class PatientFrames {
  private readonly draw: () => void;
  private changedAt = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(draw: () => void) {
    this.draw = draw;
  }

  noteChange(): void {
    this.changedAt = performance.now();
  }

  get isWaiting(): boolean {
    return this.restsIn() > 0;
  }

  ask(): void {
    const wait = this.restsIn();
    if (wait <= 0) {
      this.draw();
      return;
    }
    this.timer ??= setTimeout(() => {
      this.timer = null;
      this.ask();
    }, wait);
  }

  stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
    }
  }

  private restsIn(): number {
    return this.changedAt + RESTS_AFTER - performance.now();
  }
}
