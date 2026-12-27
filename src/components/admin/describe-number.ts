const numberFormat = new Intl.NumberFormat("en-US");

export function describeNumber(amount: number): string {
  return numberFormat.format(amount);
}
