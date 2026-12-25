const UNTIL_QUIET = 3;

export class QuietRefreshes {
  private waiting = 0;

  start(count: number, draw: (index: number) => void): void {
    this.stop();
    let refresh = -UNTIL_QUIET;
    const next = (): void => {
      refresh += 1;
      if (refresh < count) {
        this.waiting = requestAnimationFrame(next);
      }
      if (refresh > 0) {
        draw(refresh);
      }
    };
    this.waiting = requestAnimationFrame(next);
  }

  stop(): void {
    cancelAnimationFrame(this.waiting);
  }
}
