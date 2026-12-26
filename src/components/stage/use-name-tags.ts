import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

import type { NameFit, NameSize, NameToFit } from "../../lib/names-apart.ts";

type NameSizes = NameToFit["sizes"];
export type NameTag = { label: HTMLElement; fit: NameFit | null; sizes: NameSizes | null };
type NameTags = { of: (label: HTMLElement) => NameTag; stop: () => void };

export function useNameTags(): NameTags["of"] {
  const tags = useMemo(() => watchNames(), []);
  useEffect(() => tags.stop, [tags]);
  return tags.of;
}

export function sizesOf(tag: NameTag): NameSizes {
  tag.sizes ??= measure(tag);
  return tag.sizes;
}

function watchNames(): NameTags {
  let tags = new WeakMap<Element, NameTag>();
  const observer = new ResizeObserver((changes) => {
    for (const { target } of changes) {
      const tag = tags.get(target);
      if (tag) {
        tag.sizes = null;
      }
    }
    invalidate();
  });

  function watch(label: HTMLElement): NameTag {
    const tag = { label, fit: null, sizes: null };
    tags.set(label, tag);
    for (const line of label.querySelectorAll("strong, span")) {
      tags.set(line, tag);
      observer.observe(line);
    }
    return tag;
  }

  return {
    of: (label) => tags.get(label) ?? watch(label),
    stop: () => {
      observer.disconnect();
      tags = new WeakMap();
    },
  };
}

function measure({ label, fit }: NameTag): NameSizes {
  const name = sizeOf(label.querySelector("strong"));
  const area = sizeOf(label.querySelector("span"));
  const both = { width: Math.max(name.width, area.width), height: name.height + area.height };
  const whole = sizeOf(label);
  const inside = fit === "name" ? name : both;
  const [across, down] = [whole.width - inside.width, whole.height - inside.height];
  return {
    full: { width: both.width + across, height: both.height + down },
    name: { width: name.width + across, height: name.height + down },
  };
}

function sizeOf(element: Element | null): NameSize {
  const { width = 0, height = 0 } = element?.getBoundingClientRect() ?? {};
  return { width, height };
}
