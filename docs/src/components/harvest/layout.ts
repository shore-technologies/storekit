// The object of the landing page animation: the panel with its keys and the
// box names under it. The animation (engine.ts) and the images that stand in
// for it (scripts/render-hero.mjs) draw the same object, with these
// measures, times and colours.
//
// All sizes are in units of the object, which is 480 units wide: as wide as
// the stage, and wider than the crate. On a wide screen one unit of the
// object is one unit of the stage. On a narrow screen the object keeps the
// width of the page, and the crate takes the height that is left.

export const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** The keys that the object shows: the first one is being stored. */
export const KEYS = 3;
/** The most elements of one array. */
export const ARRAY_MOST = 3;

export const PANEL = { x: 1, y: 1, width: 478, radius: 14 };
/** The text of the object: where a key starts, how far an element is set in, and its size. */
export const TEXT = { x: 24, indent: 16, size: 14 };
export const ROW = 19;
/** The baseline of a row of the object. */
export const rowY = (row: number) => 28 + ROW * row;
/** The height of the panel when the array of its first key has this many elements. */
export const panelHeight = (elements: number) =>
  rowY(elements + KEYS) + 12 - PANEL.y;
/** The mark behind an element that is being stored: from above its baseline. */
export const MARK = { x: 10, width: 460, above: 13.5, height: 17, radius: 5 };

/** A box name: the row in which the names wait, and the size of one. */
export const CHIP = {
  y: 173,
  height: 24,
  gap: 6,
  /** The room beside the text, on both sides together. */
  pad: 16,
  radius: 7,
  size: 12.5,
  /** The baseline of the text, below the middle. */
  baseline: 4.3,
};

/**
 * Where the object ends, in its units: the top of the row of box names. The
 * stage below it belongs to the crate; produce appears in that row.
 */
export const OBJECT_HEIGHT = CHIP.y - CHIP.height / 2;
/** The height of the image of the object: the row of box names is in it. */
export const OBJECT_VIEW = CHIP.y + CHIP.height / 2 + 5;
/**
 * The image of the stage starts this far above the end of the object:
 * large produce appears there, behind the object.
 */
export const STAGE_LEAD = 40;

// The times of one array, in seconds from its start: its box names leave
// their elements, wait in a row and go to where the produce appears; then
// the produce falls, and after a while the next array starts.
export const CHIPS_LEAVE = 0.15;
export const CHIPS_WAIT = 0.5;
export const CHIPS_MEET = 0.9;
export const DROP = 1.15;
export const AFTER_DROP = 1.3;
export const NEXT_ARRAY = 0.45;

/** The colours of the object, for the dark and for the light theme. */
export const THEMES = {
  dark: {
    panel: "#263341",
    panelEdge: "#3a4b5e",
    key: "#eef3f7",
    punct: "#a7b4c2",
    value: "#fccc44",
    mark: "rgba(228, 164, 51, 0.22)",
    chip: "#263341",
    chipEdge: "#e4a433",
    chipText: "#fccc44",
  },
  // On the white page the object is a pale card. Its values have the dark
  // red of the links: 6.3:1 on the card.
  light: {
    panel: "#f6f8fa",
    panelEdge: "#c3ccd6",
    key: "#1d2b38",
    punct: "#55657a",
    value: "#a43424",
    mark: "rgba(228, 164, 51, 0.3)",
    chip: "#fff6e0",
    chipEdge: "#d08f1e",
    chipText: "#1d2b38",
  },
};
