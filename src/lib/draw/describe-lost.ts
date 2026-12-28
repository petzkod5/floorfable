export function describeLost(lost: number): string {
  if (lost <= 0) {
    return "";
  }
  return lost === 1 ? ", and one door or window went" : `, and ${lost} doors and windows went`;
}
