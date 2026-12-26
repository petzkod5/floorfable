export function nearest<Option>(options: [Option, ...Option[]], farness: (option: Option) => number): Option {
  let [best] = options;
  for (const option of options) {
    if (farness(option) < farness(best)) {
      best = option;
    }
  }
  return best;
}
