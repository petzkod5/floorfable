import { invalidate } from "@react-three/fiber";

export class SettledWish {
  private last = "";
  private granted = "";

  isNew(wanted: string): boolean {
    if (wanted === this.granted) {
      return false;
    }
    if (wanted !== this.last) {
      this.last = wanted;
      invalidate();
      return false;
    }
    this.granted = wanted;
    return true;
  }

  forget(): void {
    this.last = "";
    this.granted = "";
  }
}
