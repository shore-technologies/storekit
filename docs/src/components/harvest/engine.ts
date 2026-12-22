// The animation of the landing page, as a physics simulation.
//
// A panel shows an object: a list of keys, each with an array. A key is a
// type of produce, with an array of that type in different sizes, or it is
// "assorted", with an array of different types. The array of the first key
// is split into the box names of its elements, they become vegetables, and
// all of them fall into the crate at once. Then the list moves on to its
// next key. When the crate is full, what lands on its heap rolls over its
// sides and falls out of the window, where it is removed. A crate with a
// heap is pulled away to the right: what lies loose on it falls off on the
// way. Then an empty crate arrives.
//
// Positions are in CSS pixels of the document. The hero has two images, of
// the object and of the stage with the crate (Hero.astro), and the canvas
// draws each where its image is. The stage is 480 units wide; `unit` is the
// pixels for one of its units. The object has a unit of its own (layout.ts):
// on a narrow screen it keeps the width of the page, and the stage is
// smaller.
import Matter from "matter-js";
import {
  AFTER_DROP,
  ARRAY_MOST,
  CHIP,
  CHIPS_LEAVE,
  CHIPS_MEET,
  CHIPS_WAIT,
  DROP,
  FONT,
  KEYS,
  MARK,
  NEXT_ARRAY,
  PANEL,
  TEXT,
  THEMES,
  panelHeight,
  rowY,
} from "./layout";
import { OPENING } from "./opening";
import { GRAVITY, SOLVER, crateWalls, produceBody } from "./world";
import {
  CRATE,
  KINDS,
  SIZES,
  STAGE,
  renderSprites,
  type Bitmap,
  type Quality,
  type Size,
  type Sprites,
} from "./sprites";

const { Body, Composite, Engine } = Matter;

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** One step of the physics, in milliseconds. */
const STEP = 1000 / 60;
/** A crate is full when its produce covers this part of its inside. */
const FULL = 0.5;
/** A crate is shipped after this many arrays, full or not. */
const ARRAY_LIMIT = 30;
/** The room for the elements of one array, side by side above the crate. */
const ARRAY_WIDTH = 262;
/** A crate has a heap when produce lies this many units above its rim. */
const HEAP = 30;
/** Below this speed, in pixels for each step, produce is still. */
const CALM_SPEED = 0.4;
/** The canvas reaches this far above and below the window. */
const MARGIN = 240;

const SHIP_SECONDS = 1.6;
const ARRIVE_SECONDS = 0.9;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** One element of an array: one vegetable. */
interface Piece {
  kind: number;
  quality: Quality;
  size: Size;
  /** Where it appears, in units from the middle of the stage. */
  x: number;
  dropped: boolean;
}

/** One key of the object and its array: what falls into the crate at once. */
interface Entry {
  /** The type of its produce; null for the key of different types. */
  kind: number | null;
  /** Empty until the key is the first of the list. */
  elements: Piece[];
  /** When it came to its place in the panel. */
  since: number;
  /** When its array began to leave; null while it waits. */
  started: number | null;
}

/** One vegetable in the world. */
interface Item {
  body: Matter.Body;
  kind: number;
  quality: Quality;
  /** Pixels for one unit of its drawing. */
  scale: number;
  /** The middle of its shape, in units of its drawing. */
  cx: number;
  cy: number;
  /** Whether it is in the crate that is being filled. */
  inCrate: boolean;
  /**
   * Whether it is drawn in front of the planks. Produce is behind them
   * until it has left the crate: past the ends of its planks, or below it.
   */
  front: boolean;
  born: number;
}

interface Layout {
  /** The size of the document. */
  width: number;
  height: number;
  unit: number;
  /** The origin of the stage. */
  x: number;
  y: number;
  /** The object: the pixels for one of its units, and its origin. */
  panel: { unit: number; x: number; y: number };
}

type Phase = "arriving" | "filling" | "leaving";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const random = (from: number, to: number) => from + Math.random() * (to - from);
const whole = (from: number, to: number) => Math.floor(random(from, to + 1));
const clamp = (value: number, from = 0, to = 1) =>
  Math.min(to, Math.max(from, value));
const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const easeIn = (p: number) => p ** 3;
/**
 * A crate that is pulled away: it starts from rest, is soon at a walk, and
 * goes faster and faster.
 */
const pullAway = (p: number) => 0.3 * p ** 1.7 + 0.7 * p ** 3;
/** Arrives a little too far, then settles. */
const settle = (p: number) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;

/** One of the choices; a choice with more weight comes more often. */
const weighted = <T>(choices: readonly T[], weight: (choice: T) => number) => {
  const weights = choices.map(weight);
  let at = Math.random() * weights.reduce((sum, value) => sum + value, 0);
  for (const [index, value] of weights.entries()) {
    at -= value;
    if (at <= 0) return choices[index];
  }
  return choices[choices.length - 1];
};

const SIZE_ORDER: Size[] = ["L", "M", "S"];

const keyOf = (entry: Entry) =>
  entry.kind === null ? "assorted" : KINDS[entry.kind].key;

/** The fields of an element. Under the key of different types it names its type. */
const fieldsOf = (element: Piece, typed: boolean): [string, string][] => [
  ...(typed
    ? ([["type", `"${KINDS[element.kind].key}"`]] as [string, string][])
    : []),
  ["quality", `"${element.quality}"`],
  ["size", `"${element.size}"`],
];

/** How wide one is as it appears, in units. Long produce may lean. */
const widthOf = (kind: number, size: Size) => {
  const { shape } = KINDS[kind];
  const width =
    shape.type === "circle"
      ? 2 * shape.r
      : 1.3 *
        (Math.max(...shape.points.map(([x]) => x)) -
          Math.min(...shape.points.map(([x]) => x)));
  return width * SIZES[size] + 6;
};

// ---------------------------------------------------------------------------
// The simulation
// ---------------------------------------------------------------------------

export const startHarvest = async (canvas: HTMLCanvasElement) => {
  const object = document.querySelector<HTMLImageElement>(
    "[data-harvest-object]",
  );
  const stage = document.querySelector<HTMLImageElement>(
    "[data-harvest-stage]",
  );
  const context = canvas.getContext("2d");
  if (!object || !stage || !context) return;

  /** The styles of the hero put the two images where the page has room for them. */
  const measure = (): Layout => {
    const above = object.getBoundingClientRect();
    const below = stage.getBoundingClientRect();
    // The image of the stage ends with the stage.
    const unit = below.width / STAGE.width;
    return {
      width: document.documentElement.clientWidth,
      // Not the height that scrolls: the canvas itself must not count.
      height: Math.round(document.body.getBoundingClientRect().height),
      unit,
      x: below.left + window.scrollX,
      y: below.bottom - STAGE.height * unit + window.scrollY,
      panel: {
        unit: above.width / STAGE.width,
        x: above.left + window.scrollX,
        y: above.top + window.scrollY,
      },
    };
  };

  let layout = measure();
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  let sprites: Sprites = await renderSprites(layout.unit * ratio);

  const engine = Engine.create(SOLVER);
  const world = engine.world;

  let clock = 0;
  let items: Item[] = [];
  let walls: Matter.Body[] = [];
  /**
   * What moves with a crate that is pulled away: its sides and the produce
   * in it, each with the place where it was when the crate stood.
   */
  let load: { body: Matter.Body; home: number }[] = [];
  /**
   * The produce of the load that is thrown out of the crate on its way,
   * each with the part of the way after which it is thrown.
   */
  let tossed: { item: Item; at: number }[] = [];
  /** The kind of the key that was stored last; undefined before the first. */
  let previous: number | null | undefined;
  /** The keys of the object. The first one is being stored. */
  let queue: Entry[] = [];
  let nextEntryAt = 0;
  /** The height of the panel as it is drawn; it follows the array. */
  let shownHeight = panelHeight(ARRAY_MOST);
  /** Where the canvas is in the document, and how high it is. */
  let canvasTop = 0;
  let canvasHeight = 0;

  const crate = {
    phase: "arriving" as Phase,
    since: 0,
    /** How far the crate is from its place, in pixels. */
    offset: 0,
    /** How far it moves in one step, in pixels. */
    speed: 0,
    alpha: 0,
    arrays: 0,
    /** How many have rolled out of it. */
    overflow: 0,
    /** How many must roll out of it, once it is full, before it is shipped. */
    spill: 0,
  };

  const stageX = (units: number) => layout.x + units * layout.unit;
  const stageY = (units: number) => layout.y + units * layout.unit;
  const objectX = (units: number) => layout.panel.x + units * layout.panel.unit;
  const objectY = (units: number) => layout.panel.y + units * layout.panel.unit;

  /** Whether any of the object or the stage is in the window. */
  const inView = () =>
    stageY(STAGE.height) > window.scrollY &&
    objectY(0) < window.scrollY + window.innerHeight;

  // -- The crate in the world ---------------------------------------------------

  /** The floor and the two sides of the crate, where the crate stands. */
  const buildWalls = () => {
    Composite.remove(world, walls);
    walls = crateWalls({ x: stageX, y: stageY, unit: layout.unit });
    Composite.add(world, walls);
  };

  const removeWalls = () => {
    Composite.remove(world, walls);
    walls = [];
  };

  // -- The object -------------------------------------------------------------

  /** The part of the inside of the crate that its produce covers. */
  const fill = () => {
    const inside =
      (CRATE.right - CRATE.left) * (CRATE.floor - CRATE.rim) * layout.unit ** 2;
    return (
      items
        .filter((item) => item.inCrate)
        .reduce((sum, item) => sum + item.body.area, 0) / inside
    );
  };

  /** How far the crate is filled: 0 for an empty one, 1 for a full one. */
  const progress = () => clamp(fill() / FULL);

  /** The area of each colour in the crate, with what waits in the list. */
  const colours = () => {
    const area = { green: 0, gold: 0, red: 0 };
    for (const item of items) {
      if (item.inCrate) area[KINDS[item.kind].family] += item.body.area;
    }
    const waiting = 1500 * layout.unit ** 2;
    for (const each of queue) {
      if (each.kind !== null) area[KINDS[each.kind].family] += waiting;
    }
    return area;
  };

  /**
   * A type of produce. It is random, but it looks at the crate: large
   * produce comes first and small produce fills the gaps at the end, and a
   * colour that the crate has much of becomes rare.
   */
  const pickKind = (
    at: number,
    without: (number | null | undefined)[],
    area: ReturnType<typeof colours>,
  ) => {
    const total = area.green + area.gold + area.red;
    return weighted(
      KINDS.map((_, index) => index).filter(
        (index) => !without.includes(index),
      ),
      (index) => {
        const { bulk, family } = KINDS[index];
        const fits = Math.exp(-(((bulk - (1 - at)) / 0.35) ** 2));
        const share = total > 0 ? area[family] / total : 1 / 3;
        return (0.03 + fits) / (0.2 + 3 * share);
      },
    );
  };

  /** A new key for the end of the list: a type that is not in the list yet. */
  const newEntry = (): Entry => {
    const entry = { elements: [], since: clock, started: null };
    // Now and then a key holds produce of different types.
    if (
      previous !== null &&
      queue.every((each) => each.kind !== null) &&
      Math.random() < 0.4
    ) {
      return { kind: null, ...entry };
    }
    // The keys before this one fill the crate further.
    const ahead = clamp(progress() + 0.3 * queue.length);
    const listed = queue.map((each) => each.kind);
    return {
      kind: pickKind(ahead, [...listed, previous], colours()),
      ...entry,
    };
  };

  /** Writes the array of a key. The largest comes first. */
  const fillArray = (entry: Entry) => {
    const at = progress();
    const quality = () =>
      weighted(["A", "B", "C"] as Quality[], (each) =>
        each === "A" ? 5 : each === "B" ? 3 : 2,
      );
    entry.elements = [];
    if (entry.kind === null) {
      // Different types, each of them once.
      const area = colours();
      const listed = queue.map((each) => each.kind);
      for (let index = 0; index < ARRAY_MOST; index++) {
        const later = clamp(at + 0.14 * index);
        const kind = pickKind(
          later,
          [...listed, previous, ...entry.elements.map((each) => each.kind)],
          area,
        );
        const size = weighted(SIZE_ORDER, (each) =>
          each === "L"
            ? lerp(6, 1, later)
            : each === "M"
              ? 3
              : lerp(1, 6, later),
        );
        area[KINDS[kind].family] += 4000 * layout.unit ** 2;
        entry.elements.push({
          kind,
          quality: quality(),
          size,
          x: 0,
          dropped: false,
        });
      }
      entry.elements.sort(
        (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size),
      );
    } else {
      // One type, each of another size: large ones at the start of a
      // crate, small ones toward its end.
      const kind = entry.kind;
      const [least, most] = KINDS[kind].count;
      const sizes = [...SIZE_ORDER];
      while (sizes.length > whole(least, most)) {
        const out = weighted(sizes, (size) =>
          size === "L" ? lerp(1, 6, at) : size === "M" ? 2 : lerp(6, 1, at),
        );
        sizes.splice(sizes.indexOf(out), 1);
      }
      for (const size of sizes) {
        entry.elements.push({
          kind,
          quality: quality(),
          size,
          x: 0,
          dropped: false,
        });
      }
    }
    arrange(entry);
  };

  /**
   * Puts the elements of an array side by side above the inside of the
   * crate, where they appear. The array holds no more than fit there.
   */
  const arrange = (entry: Entry) => {
    const total = () =>
      entry.elements.reduce(
        (sum, element) => sum + widthOf(element.kind, element.size),
        0,
      );
    while (entry.elements.length > 1 && total() > ARRAY_WIDTH) {
      entry.elements.pop();
    }

    const order = entry.elements
      .map((element) => ({ element, at: Math.random() }))
      .sort((a, b) => a.at - b.at)
      .map(({ element }) => element);
    const spare = Math.max(0, ARRAY_WIDTH - total());
    let left = -ARRAY_WIDTH / 2 + random(0.2, 0.8) * spare;
    for (const element of order) {
      const width = widthOf(element.kind, element.size);
      element.x = left + width / 2;
      left += width;
    }
  };

  /** The keys with which the object opens: the image of the hero shows them. */
  const openingList = (): Entry[] =>
    OPENING.map(({ key, elements = [] }) => {
      const kind =
        key === null ? null : KINDS.findIndex((each) => each.key === key);
      return {
        kind,
        elements: elements.map(([quality, size]) => ({
          kind: kind ?? 0,
          quality,
          size,
          x: 0,
          dropped: false,
        })),
        since: -1,
        started: null,
      };
    });

  /** A new list of keys, for an empty crate: the largest produce leads. */
  const newList = () => {
    if (previous === undefined) {
      // The image of the hero showed these lines: they are in their place.
      queue = openingList();
      arrange(queue[0]);
      return;
    }
    queue = [];
    while (queue.length < KEYS) queue.push(newEntry());
    fillArray(queue[0]);
    for (const each of queue) each.since = clock;
  };

  // -- Produce ------------------------------------------------------------------

  const drop = (element: Piece) => {
    const { body, scale, cx, cy } = produceBody(
      element.kind,
      element.size,
      stageX(CRATE.spawn.x + element.x),
      stageY(CRATE.spawn.y + random(-6, 6)),
      layout.unit,
      random,
    );
    Composite.add(world, body);
    items.push({
      body,
      kind: element.kind,
      quality: element.quality,
      scale,
      cx,
      cy,
      inCrate: true,
      front: false,
      born: clock,
    });
  };

  const remove = (item: Item) => {
    Composite.remove(world, item.body);
    items = items.filter((other) => other !== item);
  };

  /** Follows each vegetable: whether it left the crate, and whether it left the window. */
  const follow = () => {
    // Out of the crate is past the ends of its planks.
    const left = stageX(CRATE.edge);
    const right = stageX(CRATE.left + CRATE.right - CRATE.edge);
    const below = stageY(CRATE.floor + 30);
    const floor = stageY(CRATE.floor + 3);
    // A crate that is pulled away takes its planks with it.
    const moved = crate.phase === "leaving" ? crate.offset : 0;
    const clear = 6 * layout.unit;
    const out = Math.max(
      canvasTop + canvasHeight,
      window.scrollY + window.innerHeight,
    );
    for (const item of items) {
      const { x, y } = item.body.position;
      if (
        item.inCrate &&
        crate.phase === "filling" &&
        (x < left || x > right || y > below)
      ) {
        item.inCrate = false;
        crate.overflow += 1;
      }
      if (!item.front) {
        const { min, max } = item.body.bounds;
        item.front =
          max.x < left + moved + clear ||
          min.x > right + moved - clear ||
          y > floor;
      }
      // What fell out of the window, or beside it, is gone.
      if (
        !item.inCrate &&
        (y > out + 120 || x < -200 || x > layout.width + 200)
      ) {
        remove(item);
      }
    }
  };

  // -- The crate ------------------------------------------------------------------

  /** An empty crate stands in its place, with its sides in the world. */
  const stand = () => {
    crate.phase = "filling";
    crate.offset = 0;
    crate.alpha = 1;
    buildWalls();
    nextEntryAt = clock + 0.3;
  };

  const arrive = () => {
    crate.phase = "arriving";
    crate.since = clock;
    crate.arrays = 0;
    crate.overflow = 0;
    crate.spill = whole(1, 3);
  };

  /**
   * The crate is pulled away. What lies in it, below its rim, goes with it
   * as one load. What lies loose on the heap stays behind: it slides off
   * and falls.
   */
  const ship = () => {
    crate.phase = "leaving";
    crate.since = clock;
    crate.speed = 0;
    const rim = stageY(CRATE.rim);
    load = walls.map((body) => ({ body, home: body.position.x }));
    const loaded: Item[] = [];
    for (const item of items) {
      if (!item.inCrate) continue;
      if (item.body.position.y > rim) {
        Body.setStatic(item.body, true);
        // The load pushes what lies on it, and does not throw it.
        item.body.restitution = 0;
        load.push({ body: item.body, home: item.body.position.x });
        loaded.push(item);
      } else {
        // It lies as it lay. When the crate pulls harder than it grips, it
        // falls behind, rolls and drops off the heap.
        item.inCrate = false;
        item.body.friction = Math.min(item.body.friction, 0.25);
        item.body.restitution = 0.1;
      }
    }
    // When the crate is fast, it loses a few from the top of its load.
    tossed = loaded
      .sort((a, b) => a.body.position.y - b.body.position.y)
      .slice(0, whole(2, 4))
      .map((item) => ({ item, at: random(0.55, 0.88) }));
  };

  /**
   * One of the load comes loose and is thrown up, just high enough to clear
   * the side of the crate: the crate goes on without it.
   */
  const toss = (item: Item) => {
    load = load.filter((each) => each.body !== item.body);
    Body.setStatic(item.body, false);
    item.inCrate = false;
    item.body.friction = Math.min(item.body.friction, 0.25);
    item.body.restitution = 0.1;
    const rise = Math.max(0, item.body.bounds.max.y - stageY(CRATE.rim - 14));
    const gravity = engine.gravity.scale * STEP ** 2;
    Body.setVelocity(item.body, {
      x: crate.speed * random(0.5, 0.75),
      y: -Math.min(Math.sqrt(2 * gravity * rise), 5.4 * layout.unit),
    });
    Body.setAngularVelocity(item.body, random(-0.12, 0.12));
  };

  /** The crate is out of the window: it is gone, with what is in it. */
  const leave = () => {
    load = [];
    tossed = [];
    removeWalls();
    for (const item of [...items]) {
      if (item.inCrate || item.body.position.x > layout.width) remove(item);
      else item.front = true;
    }
    arrive();
  };

  const runCrate = () => {
    const elapsed = clock - crate.since;
    const width = CRATE.box[2] * layout.unit;
    if (crate.phase === "arriving") {
      const p = clamp(elapsed / ARRIVE_SECONDS);
      crate.offset = -0.6 * width * (1 - settle(p));
      crate.alpha = clamp(p / 0.45);
      if (p === 1) stand();
    } else if (crate.phase === "leaving") {
      const p = clamp(elapsed / SHIP_SECONDS);
      const distance =
        layout.width - (layout.x + CRATE.box[0] * layout.unit) + 40;
      const offset = distance * pullAway(p);
      crate.speed = offset - crate.offset;
      crate.offset = offset;
      for (const { item, at } of tossed) if (p >= at) toss(item);
      tossed = tossed.filter(({ at }) => p < at);
      for (const { body, home } of load) {
        Body.setPosition(body, { x: home + offset, y: body.position.y });
        Body.setVelocity(body, { x: crate.speed, y: 0 });
      }
      if (p === 1) leave();
    }
  };

  /** Whether the crate has a heap: produce that lies well above its rim. */
  const heaped = () => {
    const limit = stageY(CRATE.rim - HEAP);
    return (
      items.filter(
        (item) =>
          item.inCrate &&
          item.body.speed < CALM_SPEED &&
          item.body.position.y < limit,
      ).length >= 2
    );
  };

  const runEntry = () => {
    if (crate.phase !== "filling") return;
    const entry = queue[0];
    if (entry.started === null) {
      // A reader who cannot see the crate gets no produce over the text.
      if (clock < nextEntryAt || !inView()) return;
      // A crate with a heap takes no more.
      if (heaped()) {
        ship();
        newList();
        return;
      }
      entry.started = clock;
    }
    const elapsed = clock - entry.started;
    // The whole array falls at once.
    if (elapsed >= DROP) {
      for (const element of entry.elements) {
        if (!element.dropped) drop(element);
        element.dropped = true;
      }
    }
    if (elapsed < DROP + AFTER_DROP) return;

    // The array is stored. A crate leaves when it is full and spills.
    crate.arrays += 1;
    previous = entry.kind;
    if (
      (fill() >= FULL && crate.overflow >= crate.spill) ||
      crate.arrays >= ARRAY_LIMIT
    ) {
      ship();
      newList();
    } else {
      // The list moves on: its next key is the first now.
      queue.shift();
      queue.push(newEntry());
      fillArray(queue[0]);
      for (const each of queue) each.since = clock;
    }
    nextEntryAt = clock + NEXT_ARRAY;
  };

  // -- Drawing --------------------------------------------------------------------

  const drawSprite = (
    bitmap: Bitmap,
    x: number,
    y: number,
    angle: number,
    scale: number,
    cx: number,
    cy: number,
  ) => {
    const [left, top, width, height] = bitmap.box;
    context.translate(x, y);
    context.rotate(angle);
    context.drawImage(
      bitmap.image,
      (left - cx) * scale,
      (top - cy) * scale,
      width * scale,
      height * scale,
    );
    context.rotate(-angle);
    context.translate(-x, -y);
  };

  const drawItem = (item: Item) => {
    const grown = lerp(0.3, 1, easeOut(clamp((clock - item.born) / 0.2)));
    drawSprite(
      sprites.produce(item.kind, item.quality),
      item.body.position.x,
      item.body.position.y,
      item.body.angle,
      item.scale * grown,
      item.cx,
      item.cy,
    );
  };

  const drawCrate = (bitmap: Bitmap) => {
    const [left, top, width, height] = bitmap.box;
    context.globalAlpha = crate.alpha;
    context.drawImage(
      bitmap.image,
      stageX(left) + crate.offset,
      stageY(top),
      width * layout.unit,
      height * layout.unit,
    );
    context.globalAlpha = 1;
  };

  /** The keys, the array of the first one, the mark behind it, and its box names. */
  const drawObject = () => {
    const { unit } = layout.panel;
    // Starlight names the theme of the page on its root element.
    const colors =
      THEMES[
        document.documentElement.dataset.theme === "light" ? "light" : "dark"
      ];
    const entry = queue[0];
    const key = keyOf(entry);
    const elapsed = entry.started === null ? -1 : clock - entry.started;

    shownHeight = lerp(shownHeight, panelHeight(entry.elements.length), 0.2);
    context.fillStyle = colors.panel;
    context.strokeStyle = colors.panelEdge;
    context.lineWidth = 2 * unit;
    context.beginPath();
    context.roundRect(
      objectX(PANEL.x),
      objectY(PANEL.y),
      PANEL.width * unit,
      shownHeight * unit,
      PANEL.radius * unit,
    );
    context.fill();
    context.stroke();

    // After the list has moved on, its lines come up into their place.
    const moved = easeOut(clamp((clock - entry.since) / 0.35));
    const rise = (1 - moved) * 10 * unit;
    context.font = `${TEXT.size * unit}px ${FONT}`;
    context.textBaseline = "alphabetic";
    context.textAlign = "left";
    let x = 0;
    let y = 0;
    const write = (text: string, color: string) => {
      context.fillStyle = color;
      context.fillText(text, x, y);
      x += context.measureText(text).width;
    };

    x = objectX(TEXT.x);
    y = objectY(rowY(0)) + rise;
    context.globalAlpha = moved;
    write(`${key}:`, colors.key);
    write(" [", colors.punct);

    /** Where each element is written: its box name leaves from there. */
    const origins: { x: number; y: number }[] = [];
    for (const [index, element] of entry.elements.entries()) {
      y = objectY(rowY(index + 1)) + rise;
      if (elapsed >= 0) {
        context.globalAlpha =
          clamp(elapsed / 0.15) * (1 - clamp((elapsed - DROP) / 0.25));
        context.fillStyle = colors.mark;
        context.beginPath();
        context.roundRect(
          objectX(MARK.x),
          y - MARK.above * unit,
          MARK.width * unit,
          MARK.height * unit,
          MARK.radius * unit,
        );
        context.fill();
      }
      // An element that is stored turns pale.
      context.globalAlpha = moved * (element.dropped ? 0.45 : 1);
      x = objectX(TEXT.x + TEXT.indent);
      const from = x;
      write("{ ", colors.punct);
      const fields = fieldsOf(element, entry.kind === null);
      for (const [field, [name, value]] of fields.entries()) {
        if (field > 0) write(", ", colors.punct);
        write(`${name}: `, colors.punct);
        write(value, colors.value);
      }
      write(" },", colors.punct);
      origins.push({ x: (from + x) / 2, y: y - 4 * unit });
    }
    x = objectX(TEXT.x);
    y = objectY(rowY(entry.elements.length + 1)) + rise;
    context.globalAlpha = moved;
    write("],", colors.punct);

    // The keys that wait: their arrays are closed.
    for (const [index, waiting] of queue.slice(1).entries()) {
      x = objectX(TEXT.x);
      y = objectY(rowY(entry.elements.length + 2 + index)) + rise;
      context.globalAlpha = moved * 0.7;
      write(`${keyOf(waiting)}:`, colors.key);
      write(" [ \u2026 ],", colors.punct);
    }
    context.globalAlpha = 1;

    if (elapsed < CHIPS_LEAVE || elapsed >= DROP) return;

    // The box names, one for the boxes of each element: they leave their
    // element, wait in a row, then go to where their vegetable appears.
    context.font = `${CHIP.size * unit}px ${FONT}`;
    context.textAlign = "center";
    const names = entry.elements.map((_, index) => `o_${key}[${index}].*`);
    const widths = names.map(
      (name) => context.measureText(name).width + CHIP.pad * unit,
    );
    const total =
      widths.reduce((sum, width) => sum + width, 0) +
      CHIP.gap * unit * (names.length - 1);
    let left = objectX(PANEL.x + PANEL.width / 2) - total / 2;
    for (const [index, name] of names.entries()) {
      const width = widths[index];
      const rest = { x: left + width / 2, y: objectY(CHIP.y) };
      left += width + CHIP.gap * unit;
      let at: { x: number; y: number };
      let size: number;
      let alpha: number;
      if (elapsed < CHIPS_MEET) {
        const p = easeOut(
          clamp((elapsed - CHIPS_LEAVE) / (CHIPS_WAIT - CHIPS_LEAVE)),
        );
        at = {
          x: lerp(origins[index].x, rest.x, p),
          y: lerp(origins[index].y, rest.y, p),
        };
        size = lerp(0.6, 1, p);
        alpha = p;
      } else {
        const p = easeIn(clamp((elapsed - CHIPS_MEET) / (DROP - CHIPS_MEET)));
        at = {
          x: lerp(rest.x, stageX(CRATE.spawn.x + entry.elements[index].x), p),
          y: lerp(rest.y, stageY(CRATE.spawn.y), p),
        };
        size = lerp(1, 0.5, p);
        alpha = 1 - p;
      }
      context.save();
      context.translate(at.x, at.y);
      context.scale(size, size);
      context.globalAlpha = alpha;
      context.fillStyle = colors.chip;
      context.strokeStyle = colors.chipEdge;
      context.lineWidth = 1.5 * unit;
      context.beginPath();
      context.roundRect(
        -width / 2,
        (-CHIP.height / 2) * unit,
        width,
        CHIP.height * unit,
        CHIP.radius * unit,
      );
      context.fill();
      context.stroke();
      context.fillStyle = colors.chipText;
      context.fillText(name, 0, CHIP.baseline * unit);
      context.restore();
    }
  };

  /** Puts the canvas around the window, inside the page. */
  const place = () => {
    canvasHeight = Math.min(window.innerHeight + 2 * MARGIN, layout.height);
    canvasTop = clamp(
      window.scrollY - MARGIN,
      0,
      Math.max(0, layout.height - canvasHeight),
    );
    canvas.style.transform = `translateY(${canvasTop}px)`;
  };

  const resize = () => {
    place();
    canvas.style.width = `${layout.width}px`;
    canvas.style.height = `${canvasHeight}px`;
    canvas.width = Math.round(layout.width * ratio);
    canvas.height = Math.round(canvasHeight * ratio);
  };

  const draw = () => {
    place();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(ratio, 0, 0, ratio, 0, -canvasTop * ratio);
    const top = canvasTop - 120;
    const bottom = canvasTop + canvasHeight + 120;
    const visible = (y: number) => y > top && y < bottom;
    const shown = visible(objectY(0)) || visible(stageY(STAGE.height));

    // What has not left the crate is behind its planks. A stem or a leaf of
    // what lies on the floor of the crate does not show below it.
    context.save();
    context.beginPath();
    context.rect(
      0,
      canvasTop,
      layout.width,
      Math.max(0, stageY(CRATE.floor + 3) - canvasTop),
    );
    context.clip();
    if (shown) drawCrate(sprites.crateBack);
    for (const item of items) {
      if (!item.front && visible(item.body.position.y)) drawItem(item);
    }
    context.restore();
    if (shown) drawCrate(sprites.crateFront);
    for (const item of items) {
      if (item.front && visible(item.body.position.y)) drawItem(item);
    }
    if (shown) drawObject();
  };

  // -- Running --------------------------------------------------------------------

  const reset = () => {
    Composite.clear(world, false);
    engine.gravity.scale = GRAVITY * layout.unit;
    items = [];
    walls = [];
    load = [];
    tossed = [];
    previous = undefined;
    // The first crate is there when the page opens.
    arrive();
    stand();
    newList();
    resize();
  };

  /** Follows the page: a new width starts again, a new place moves the crate. */
  const relayout = async () => {
    const next = measure();
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
    const same = (a: number, b: number) => Math.abs(a - b) < 0.5;
    if (
      !same(next.width, layout.width) ||
      !same(next.unit * STAGE.width, layout.unit * STAGE.width) ||
      !same(next.panel.unit * STAGE.width, layout.panel.unit * STAGE.width) ||
      nextRatio !== ratio
    ) {
      layout = next;
      ratio = nextRatio;
      sprites = await renderSprites(layout.unit * ratio);
      reset();
    } else if (crate.phase === "leaving") {
      // A crate on its way keeps its path; the next one stands in the new place.
    } else if (!same(next.x, layout.x) || !same(next.y, layout.y)) {
      // The crate moves, and what is in it moves with it.
      for (const item of items) {
        Body.translate(item.body, {
          x: next.x - layout.x,
          y: next.y - layout.y,
        });
      }
      layout = next;
      if (walls.length > 0) buildWalls();
      resize();
    } else if (
      !same(next.height, layout.height) ||
      !same(next.panel.x, layout.panel.x) ||
      !same(next.panel.y, layout.panel.y)
    ) {
      layout = next;
      resize();
    }
  };

  let frame = 0;
  let last = 0;
  let pending = 0;
  let checked = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // After a pause, such as a hidden tab, time does not jump.
    pending = Math.min(pending + Math.min(now - last, 100), 3 * STEP);
    last = now;
    while (pending >= STEP) {
      pending -= STEP;
      clock += STEP / 1000;
      runCrate();
      runEntry();
      Engine.update(engine, STEP);
      follow();
    }
    if (now - checked > 1000) {
      checked = now;
      void relayout();
    }
    draw();
  };

  const run = () => {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  reset();
  // The canvas now draws what the images of the hero showed.
  document.documentElement.classList.add("harvest-on");
  document.addEventListener("visibilitychange", run);
  window.addEventListener("resize", () => void relayout());
  run();
};
