// The picture of the crate for the steps of the landing page
// (Journey.astro): one crate that stays while the steps scroll, and shows
// what the step in view does to the store, with the produce and the crate of
// the animation of the hero.
//
// The picture is SVG in the units of the stage (sprites.ts). Each thing in
// it that moves is a group with a class and its place in custom properties;
// the styles of Journey.astro say where it is in each step, and the change
// from step to step is a transition.
//
// What the first save puts into the crate falls there in the physics of the
// hero (world.ts), once, when the page is built: where each thing comes to
// rest is its place in the picture, and its way there is the animation of
// the save. A reader who scrolls back up to the edit sees the same way in
// reverse: the save unwinds.
import Matter from "matter-js";
import {
  CRATE,
  KINDS,
  SIZES,
  crateMarkup,
  produceMarkup,
  type Size,
} from "./sprites";
import { GRAVITY, SOLVER, crateWalls, produceBody } from "./world";

const { Body, Composite, Engine } = Matter;

/** The steps that the picture knows. */
export type SceneName =
  | "create"
  | "edit"
  | "save"
  | "sync"
  | "merge"
  | "replay";

/** The drawings that the pictures use, by the key of their produce. */
const USED = [
  "watermelon",
  "pumpkin",
  "lettuce",
  "apple",
  "carrot",
  "cucumber",
];

const kindOf = (key: string) => {
  const kind = KINDS.find((each) => each.key === key);
  if (!kind) throw new Error(`No produce is named ${key}.`);
  return kind;
};

/** The sheet of drawings: the crate in two layers, and the produce. */
export const sceneSheet = () =>
  `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs>${[
    `<g id="scene-crate-back">${crateMarkup.back}</g>`,
    `<g id="scene-crate-front">${crateMarkup.front}</g>`,
    // Nothing shows under the floor of the crate: a stem may reach there.
    `<clipPath id="scene-above-floor"><rect x="-240" y="-400" width="960" height="${CRATE.floor + 403}"/></clipPath>`,
    ...USED.map(
      (key) =>
        `<g id="scene-${key}">${produceMarkup(kindOf(key), "A", `scene-${key}-`)}</g>`,
    ),
  ].join("")}</defs></svg>`;

interface Item {
  key: string;
  size: Size;
}

/** Where a thing is: the middle of its body, and its turn in degrees. */
type Pose = [x: number, y: number, turn: number];

/** A thing of the picture, after the physics. */
interface Placed extends Item {
  /** The middle of its body in the units of its drawing. */
  cx: number;
  cy: number;
  rest: Pose;
  /** Where it is at each step of the save, from the step in which it appears. */
  path: Pose[];
  /** The step in which it appears. */
  born: number;
  /** Where it floats before it is saved. */
  wait: { x: number; y: number };
}

// What the first save puts into the crate, in the order in which it falls:
// the large things first. The apple, the last one, is the field that the
// later steps change.
const LOAD: Item[] = [
  { key: "watermelon", size: "L" },
  { key: "pumpkin", size: "L" },
  { key: "lettuce", size: "L" },
  { key: "watermelon", size: "M" },
  { key: "pumpkin", size: "M" },
  { key: "lettuce", size: "L" },
  { key: "pumpkin", size: "M" },
  { key: "watermelon", size: "S" },
  { key: "lettuce", size: "M" },
  { key: "pumpkin", size: "S" },
  { key: "watermelon", size: "S" },
  { key: "lettuce", size: "S" },
  { key: "pumpkin", size: "S" },
  { key: "apple", size: "L" },
];
const FIELD = LOAD.length - 1;
/** What the two sides of a merge bring, and where it falls from. */
const MERGED: (Item & { x: number })[] = [
  { key: "carrot", size: "L", x: 196 },
  { key: "cucumber", size: "L", x: 290 },
];

/** A step of the physics, in milliseconds. */
const STEP = 1000 / 60;
/** The steps between two things that fall. */
const APART = 5;
/** The steps in which a thing goes from where it floats to where it falls, and grows. */
const GATHER = 14;
/** The size of a thing that floats. */
const SMALL = 0.5;
/** The columns in which the load floats and falls: a thing does not fall beside the one before it. */
const COLUMNS = [0, 4, 1, 5, 2, 6, 3];
/** How far a drawing reaches from its middle, at its size. */
const reach = ({ key, size }: Item) => {
  const [, , width, height] = kindOf(key).box;
  return (Math.max(width, height) / 2) * SIZES[size];
};

/** How much faster than the physics the picture shows the save. */
const SPEED = 1.3;
/** The same picture on every build: change it to get another heap. */
const SEED = 19;

/** The same numbers on every run. */
const seeded = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const poseOf = (body: Matter.Body): Pose => [
  body.position.x,
  body.position.y,
  (body.angle * 180) / Math.PI,
];

/** The save, in the physics: the load falls into the crate, and then what a merge brings. */
const simulate = () => {
  const next = seeded(SEED);
  const random = (from: number, to: number) => from + next() * (to - from);
  const engine = Engine.create(SOLVER);
  engine.gravity.scale = GRAVITY;
  // One unit of the stage is one pixel of this world.
  Composite.add(
    engine.world,
    crateWalls({ x: (units) => units, y: (units) => units, unit: 1 }),
  );
  const kindIndex = (key: string) => KINDS.indexOf(kindOf(key));
  const rests = (bodies: Matter.Body[]) => {
    for (const body of bodies) {
      const { x, y } = body.position;
      const inside =
        x > CRATE.left &&
        x < CRATE.right &&
        y < CRATE.floor &&
        y > CRATE.top - 60;
      if (!inside || body.speed > 0.2) {
        throw new Error(
          `The picture of the steps: a thing ${inside ? "still moves" : "left the crate"}. Change LOAD or SEED in scenes.ts.`,
        );
      }
    }
  };

  const load: (Placed & { body: Matter.Body })[] = [];
  // The first thing has the time to go over the crate before it falls.
  const steps = GATHER + APART * LOAD.length + 150;
  for (let step = 0; step <= steps; step++) {
    const turn = (step - GATHER) / APART;
    if (Number.isInteger(turn) && turn >= 0 && turn < LOAD.length) {
      const index = turn;
      const column = COLUMNS[index % COLUMNS.length];
      const row = Math.floor(index / COLUMNS.length);
      const { body, cx, cy } = produceBody(
        kindIndex(LOAD[index].key),
        LOAD[index].size,
        158 + 27.5 * column,
        CRATE.rim - 70 - 40 * row,
        1,
        random,
      );
      Composite.add(engine.world, body);
      load.push({
        ...LOAD[index],
        body,
        cx,
        cy,
        rest: [0, 0, 0],
        path: [],
        born: step,
        wait: { x: 36 + 68 * column, y: CRATE.rim - 56 - 62 * row },
      });
    }
    for (const { body, path } of load) path.push(poseOf(body));
    Engine.update(engine, STEP);
  }
  rests(load.map(({ body }) => body));
  for (const each of load) {
    each.rest = each.path[each.path.length - 1];
    // The heap stays as it is under what a merge brings.
    Body.setStatic(each.body, true);
  }

  const merged = MERGED.map((each) => {
    const { body, cx, cy } = produceBody(
      kindIndex(each.key),
      each.size,
      each.x,
      CRATE.rim - 90,
      1,
      random,
    );
    Composite.add(engine.world, body);
    for (let step = 0; step < 240; step++) Engine.update(engine, STEP);
    rests([body]);
    Body.setStatic(body, true);
    return { ...each, cx, cy, rest: poseOf(body) };
  });
  return { load, merged, steps };
};

const world = simulate();
/** How long the save takes, in milliseconds. */
const SAVE = Math.round((world.steps * STEP) / SPEED);

/**
 * The steps of a path that the keyframes need: between two of them the
 * thing is, at every step, within half a unit and two degrees of the
 * straight way from the one to the other.
 */
const corners = (path: Pose[]) => {
  const fits = (from: number, to: number) => {
    for (let at = from + 1; at < to; at++) {
      const part = (at - from) / (to - from);
      const off = (value: 0 | 1 | 2) =>
        Math.abs(
          path[from][value] +
            (path[to][value] - path[from][value]) * part -
            path[at][value],
        );
      if (off(0) > 0.5 || off(1) > 0.5 || off(2) > 1.8) return false;
    }
    return true;
  };
  const kept = [0];
  let from = 0;
  while (from < path.length - 1) {
    let to = from + 1;
    while (to < path.length - 1 && fits(from, to + 1)) to++;
    kept.push(to);
    from = to;
  }
  return kept;
};

const round = (value: number) => Math.round(value * 10) / 10;
const transform = ([x, y, turn]: Pose, size = 1) =>
  `transform:translate(${round(x)}px,${round(y)}px) rotate(${round(turn)}deg)${size === 1 ? "" : ` scale(${size})`}`;

/**
 * The save of one thing, as keyframes over the time of the whole save: it
 * floats until its turn, goes over the crate and grows, and falls as the
 * physics had it.
 */
const fall = ({ path, born, wait }: Placed, name: string) => {
  const at = (step: number) => `${round((100 * step) / world.steps)}%`;
  const start: Pose = [wait.x, wait.y, path[0][2]];
  const kept = corners(path);
  const frames = [
    `0%${born > GATHER ? `,${at(born - GATHER)}` : ""}{${transform(start, SMALL)};animation-timing-function:ease-in}`,
    ...kept.map((step) => `${at(born + step)}{${transform(path[step])}}`),
    // The way back up starts from here, so the end is written out.
    ...(born + kept[kept.length - 1] < world.steps
      ? [`100%{${transform(path[path.length - 1])}}`]
      : []),
  ];
  return `@keyframes ${name}{${frames.join("")}}`;
};

/** How much faster than the save the way back up is. */
const UNWIND = 1.6;
/** The steps after the last thing falls in which the heap is made; after them it only comes to rest. */
const LANDING = 30;
/** The time of the save at which the heap is made, in milliseconds. */
const MADE = ((GATHER + APART * (LOAD.length - 1) + LANDING) * STEP) / SPEED;
/** The time in which the way back up shows the coming to rest: the heap loosens. */
const LOOSEN = 220;
/** How long the way back up takes, in milliseconds. */
const RISE = Math.round(LOOSEN + MADE / UNWIND);

/** The time of the way back up at which the picture is as at a step of the save. */
const risen = (step: number) => {
  const time = (step * STEP) / SPEED;
  return time >= MADE
    ? (LOOSEN * (SAVE - time)) / (SAVE - MADE)
    : LOOSEN + (MADE - time) / UNWIND;
};

/**
 * The times of the save, in milliseconds, for the script of the picture:
 * how long it takes, when its heap is made, in how much time the way back
 * shows the rest of it, and how much faster the way back is before that.
 * The script says from where the fall or its way back starts (`--wind`,
 * `--unwind`), so a reader who turns around in the middle of the save sees
 * it go on from where it was.
 */
export const sceneTiming = {
  save: SAVE,
  made: Math.round(MADE),
  loosen: LOOSEN,
  unwind: UNWIND,
};

/**
 * The way back of one thing, as keyframes over the time of the whole way
 * back: the fall in reverse, with its coming to rest in a moment, and then
 * to where it floats, where it gets small again.
 */
const rise = ({ path, born, wait }: Placed, name: string) => {
  const at = (step: number) =>
    `${round(Math.min(100, Math.max(0, (100 * risen(step)) / RISE)))}%`;
  const kept = corners(path).reverse();
  const frames = [
    ...(born + kept[0] < world.steps
      ? [`0%{${transform(path[path.length - 1])}}`]
      : []),
    ...kept.map(
      (step) =>
        `${at(born + step)}{${transform(path[step])}${step === 0 ? ";animation-timing-function:ease-out" : ""}}`,
    ),
    `${at(born - GATHER)},100%{${transform([wait.x, wait.y, path[0][2]], SMALL)}}`,
  ];
  return `@keyframes ${name}{${frames.join("")}}`;
};

/** The styles of the save: the fall of each thing, in the store and in the crate of a reader. */
const fallStyles = () =>
  `<style>${world.load
    .map(
      (each, index) =>
        // The ring of a change that is not saved comes back when the thing
        // is out of the crate again.
        `${fall(each, `scene-fall-${index}`)}${rise(each, `scene-rise-${index}`)}.journey [data-scene="save"]:not([data-back]) .scene-load-${index}{animation:scene-fall-${index} ${SAVE}ms linear var(--wind,0ms) both}.journey [data-scene="edit"][data-back] .scene-load-${index}{animation:scene-rise-${index} ${RISE}ms linear var(--unwind,0ms) both}.journey [data-scene="edit"][data-back] .scene-load-${index} .scene-pending{transition-delay:max(0ms,calc(var(--unwind,0ms) + ${Math.round(risen(each.born))}ms))}.journey [data-scene="sync"]:not([data-back]) .scene-copy-${index}{animation:scene-fall-${index} ${SAVE}ms linear 350ms both}`,
    )
    .join(
      "",
    )}@media (prefers-reduced-motion:reduce){.journey .picture .scene-item{animation:none!important}}</style>`;

/**
 * One vegetable. `role` is what it is in the steps: the styles move it by
 * that name. `index` is its turn among those that move together. A thing
 * that floats before it is saved has a ring around it there.
 */
const item = (
  each: Item & { cx: number; cy: number; rest: Pose } & Partial<Placed>,
  role: string,
  index = 0,
  floats = false,
) => {
  const { key, size, cx, cy, rest, wait, path } = each;
  const drawing = `<use href="#scene-${key}" transform="scale(${SIZES[size]}) translate(${round(-cx)} ${round(-cy)})"/>`;
  const place = [
    `--x:${round(rest[0])}px`,
    `--y:${round(rest[1])}px`,
    `--turn:${round(rest[2])}deg`,
    `--i:${index}`,
    ...(floats && wait && path
      ? [`--wx:${wait.x}px`, `--wy:${wait.y}px`, `--wt:${round(path[0][2])}deg`]
      : []),
  ].join(";");
  return `<g class="scene-item scene-${role}" style="${place}">${
    // A change that is not saved has a ring around it, and floats.
    floats
      ? `<g class="scene-float"><circle class="scene-pending" r="${Math.round(reach(each) + 5)}"/>${drawing}</g>`
      : drawing
  }</g>`;
};

const crate = (items: string[]) =>
  `<use href="#scene-crate-back"/><g clip-path="url(#scene-above-floor)">${items.join("")}</g><use href="#scene-crate-front"/>`;

/**
 * The picture, as an SVG document for the page: the crate of the store,
 * with its load and what a merge brings, and beside it the crate of a
 * reader, which shows only while the store is synced.
 */
export const sceneSvg = () =>
  `${fallStyles()}<svg viewBox="0 110 480 430" aria-hidden="true" focusable="false"><g class="scene-store">${crate(
    [
      ...world.load.map((each, index) =>
        item(
          each,
          `load scene-load-${index}${index === FIELD ? " scene-field" : ""}`,
          index,
          true,
        ),
      ),
      // Two sides bring a field each, and both stay.
      item(world.merged[0], "ours"),
      item(world.merged[1], "theirs"),
      // For the field itself both bring a value: this one is turned away.
      item(
        {
          ...world.load[FIELD],
          rest: [
            world.load[FIELD].rest[0],
            world.load[FIELD].rest[1],
            world.load[FIELD].rest[2] + 28,
          ],
        },
        "rival",
      ),
    ],
  )}</g><g class="scene-reader">${crate(
    world.load.map((each, index) =>
      item(each, `copy scene-copy-${index}`, index),
    ),
  )}</g></svg>`;
