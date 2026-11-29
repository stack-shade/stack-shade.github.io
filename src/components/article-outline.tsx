"use client";

import { Outline } from "@astryxdesign/core/Outline";
import type { OutlineItem } from "@astryxdesign/core/Outline";

/** "On this page" table of contents with scroll-spy. */
export function ArticleOutline({ items }: { items: OutlineItem[] }) {
  return <Outline items={items} label="On this page" density="compact" offset={72} />;
}
