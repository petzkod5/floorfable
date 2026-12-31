const NEXT_SENTENCE = /(?<=\.)\s.*$/su;
const SQUARE_METERS = / by [\d.]+ m²/u;

export function shortReason(refusal: string): string {
  return refusal.replace(NEXT_SENTENCE, "").replace(SQUARE_METERS, "").replace(/\.$/u, "");
}
