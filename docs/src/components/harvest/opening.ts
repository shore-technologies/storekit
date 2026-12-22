// The first keys of the object of the landing page. The image that stands
// where the animation draws shows them (scripts/render-hero.mjs), and the
// animation starts with them (engine.ts): when the animation takes the
// place of the image, the page does not change.
import type { Quality, Size } from "./sprites";

export interface OpeningKey {
  /** The key of a type of produce in sprites.ts; null for the key of different types. */
  key: string | null;
  /** The array of the first key: the quality and the size of each element. */
  elements?: [Quality, Size][];
}

export const OPENING: OpeningKey[] = [
  {
    key: "watermelon",
    elements: [
      ["A", "L"],
      ["B", "M"],
      ["A", "S"],
    ],
  },
  { key: "corn" },
  { key: null },
];
