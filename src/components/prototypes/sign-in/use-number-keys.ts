import { useEffect } from "react";

export function useNumberKeys<Item>(items: readonly Item[], onChoose: (item: Item) => void): void {
  useEffect(() => {
    const choose = (event: KeyboardEvent): void => {
      const isTyping = event.target instanceof HTMLInputElement;
      const item = items[Number(event.key) - 1];
      if (item !== undefined && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
        onChoose(item);
      }
    };
    addEventListener("keydown", choose);
    return () => removeEventListener("keydown", choose);
  }, [items, onChoose]);
}
