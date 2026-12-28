export class Listeners<News extends unknown[] = []> {
  readonly #all = new Set<(...news: News) => void>();

  readonly subscribe = (listener: (...news: News) => void): (() => void) => {
    this.#all.add(listener);
    return () => {
      this.#all.delete(listener);
    };
  };

  readonly tell = (...news: News): void => {
    for (const listener of this.#all) {
      listener(...news);
    }
  };
}
