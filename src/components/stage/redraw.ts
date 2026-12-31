import { _roots as roots, invalidate } from "@react-three/fiber";

export function redraw(): void {
  for (const { store } of roots.values()) {
    const state = store.getState();
    if (state.internal.active) {
      invalidate(state);
    }
  }
}
