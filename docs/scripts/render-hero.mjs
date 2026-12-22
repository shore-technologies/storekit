// Writes the images of the hero of the landing page into src/assets. They
// stand where the animation of the page (src/components/harvest) draws.
//
// - hero-object.svg and hero-crate.svg are still: the object with its first
//   keys, and the empty crate. They are what the animation shows first, so
//   the page does not change when its script takes their place.
// - hero-object-loop.svg and hero-crate-loop.svg move. A reader without
//   JavaScript sees them, and a reader who asked for less motion sees them
//   at rest: the full crate (Hero.astro).
//
// The images are drawn from the parts of the animation: the measures of the
// object, its first keys, the drawings of the crate and the produce, and the
// bodies of the physics. For the images that move, this script lets the
// produce fall once, in the same simulation as the page, and writes down
// where each one is at each moment, as CSS keyframes inside the SVG. So the
// images play in an <img>.
//
// Run `npm run hero` after a change of the drawings, of the measures or of
// the arrays below. It needs tsx, because the parts are TypeScript.
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import Matter from "matter-js";
import {
  AFTER_DROP,
  CHIP,
  CHIPS_LEAVE,
  CHIPS_MEET,
  CHIPS_WAIT,
  DROP,
  FONT,
  KEYS,
  MARK,
  NEXT_ARRAY,
  OBJECT_HEIGHT,
  OBJECT_VIEW,
  PANEL,
  STAGE_LEAD,
  TEXT,
  THEMES,
  panelHeight,
  rowY,
} from "../src/components/harvest/layout.ts";
import { OPENING } from "../src/components/harvest/opening.ts";
import {
  CRATE,
  KINDS,
  SIZES,
  STAGE,
  crateMarkup,
  produceMarkup,
} from "../src/components/harvest/sprites.ts";
import {
  GRAVITY,
  SOLVER,
  crateWalls,
  produceBody,
} from "../src/components/harvest/world.ts";

const { Composite, Engine } = Matter;

// ---------------------------------------------------------------------------
// The arrays
// ---------------------------------------------------------------------------

/**
 * The keys that the images store, in their order, each with its array. An
 * element is its quality and its size; under the key of different types,
 * `null`, it names its type first. The first keys are those with which the
 * animation opens. Together the arrays fill the crate and spill nothing:
 * the script fails when one of them leaves the crate.
 */
const ARRAYS = [
  { key: OPENING[0].key, elements: OPENING[0].elements },
  {
    key: "corn",
    elements: [
      ["A", "L"],
      ["A", "M"],
      ["A", "S"],
    ],
  },
  {
    key: null,
    elements: [
      ["pumpkin", "A", "L"],
      ["lettuce", "A", "M"],
      ["carrot", "B", "S"],
    ],
  },
  {
    key: "apple",
    elements: [
      ["A", "L"],
      ["B", "M"],
      ["A", "S"],
    ],
  },
  {
    key: "zucchini",
    elements: [
      ["A", "L"],
      ["A", "M"],
      ["B", "S"],
    ],
  },
  {
    key: "cherry",
    elements: [
      ["A", "L"],
      ["A", "M"],
      ["A", "S"],
    ],
  },
  {
    key: "carrot",
    elements: [
      ["A", "L"],
      ["B", "M"],
      ["B", "S"],
    ],
  },
  {
    key: "lettuce",
    elements: [
      ["A", "L"],
      ["A", "M"],
      ["A", "S"],
    ],
  },
  {
    key: "cucumber",
    elements: [
      ["A", "L"],
      ["A", "M"],
      ["B", "S"],
    ],
  },
];
/** Changes where the produce appears and how it turns. */
const SEED = Number(process.env.HERO_SEED ?? 4);

for (const [index, { key }] of OPENING.entries()) {
  if (ARRAYS[index].key !== key) {
    throw new Error(`The key ${index} is not the one in opening.ts.`);
  }
}

const kindOf = (name) => {
  const index = KINDS.findIndex((kind) => kind.key === name);
  if (index < 0) throw new Error(`No produce is named ${name}.`);
  return index;
};

/** The arrays with the type of each element: `typed` writes the type in the object. */
const arrays = ARRAYS.map(({ key, elements }) => ({
  name: key ?? "assorted",
  typed: key === null,
  elements: elements.map((element) => {
    const [type, quality, size] = key === null ? element : [key, ...element];
    return { kind: kindOf(type), type, quality, size, x: 0 };
  }),
}));

// ---------------------------------------------------------------------------
// The times, in seconds
// ---------------------------------------------------------------------------

const STEP = 1000 / 60;
const START = 0.4;
const EACH = DROP + AFTER_DROP + NEXT_ARRAY;
const startOf = (index) => START + EACH * index;
/** The full crate stays, leaves to the right, and an empty one arrives. */
const LEAVE = startOf(arrays.length) + 1.2;
const LEAVE_SECONDS = 0.9;
const GONE = LEAVE + LEAVE_SECONDS;
const ARRIVE = GONE + 0.3;
const LOOP = ARRIVE + 0.9;

const round = (value, digits = 1) => +value.toFixed(digits);
const percent = (seconds) => `${round((seconds / LOOP) * 100, 3)}%`;

/** `frames` is a list of [times, declarations]; "start" and "end" are 0% and 100%. */
const keyframes = (name, frames) =>
  `@keyframes ${name} {${frames
    .map(([times, css]) => {
      const selector = times
        .map((time) =>
          time === "start" ? "0%" : time === "end" ? "100%" : percent(time),
        )
        .join(",");
      return `${selector}{${css}}`;
    })
    .join("")}}`;

const EASE_OUT = "cubic-bezier(0.215,0.61,0.355,1)";
const EASE_IN = "cubic-bezier(0.55,0.055,0.675,0.19)";
/** The smallest step of time: a change at once is two frames this far apart. */
const AT_ONCE = LOOP / 20000;

// ---------------------------------------------------------------------------
// The fall of the produce
// ---------------------------------------------------------------------------

/** The same numbers on every run. */
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const next = seeded(SEED);
const random = (from, to) => from + next() * (to - from);

/** How wide one is as it appears, in units. Long produce may lean. */
const widthOf = (kind, size) => {
  const { shape } = KINDS[kind];
  const width =
    shape.type === "circle"
      ? 2 * shape.r
      : 1.3 *
        (Math.max(...shape.points.map(([x]) => x)) -
          Math.min(...shape.points.map(([x]) => x)));
  return width * SIZES[size] + 6;
};

// The elements of an array appear side by side above the inside of the
// crate, as in the animation.
const ARRAY_WIDTH = 262;
for (const { name, elements } of arrays) {
  const total = elements.reduce(
    (sum, element) => sum + widthOf(element.kind, element.size),
    0,
  );
  if (total > ARRAY_WIDTH) {
    throw new Error(`The array of ${name} is wider than the crate.`);
  }
  const order = elements
    .map((element) => ({ element, at: next() }))
    .sort((a, b) => a.at - b.at)
    .map(({ element }) => element);
  let left = -ARRAY_WIDTH / 2 + random(0.2, 0.8) * (ARRAY_WIDTH - total);
  for (const element of order) {
    const width = widthOf(element.kind, element.size);
    element.x = left + width / 2;
    left += width;
  }
}

const engine = Engine.create(SOLVER);
engine.gravity.scale = GRAVITY;
// One unit of the stage is one pixel of this world.
Composite.add(
  engine.world,
  crateWalls({ x: (units) => units, y: (units) => units, unit: 1 }),
);

/** Each vegetable, with where it is at each step from the one in which it appears. */
const items = [];
const steps = Math.round((LEAVE * 1000) / STEP);
for (let step = 0; step <= steps; step++) {
  const time = (step * STEP) / 1000;
  for (const [index, { elements }] of arrays.entries()) {
    for (const element of elements) {
      if (element.item || time < startOf(index) + DROP) continue;
      const { body, scale, cx, cy } = produceBody(
        element.kind,
        element.size,
        CRATE.spawn.x + element.x,
        CRATE.spawn.y + random(-6, 6),
        1,
        random,
      );
      Composite.add(engine.world, body);
      element.item = {
        array: index,
        kind: element.kind,
        quality: element.quality,
        body,
        scale,
        cx,
        cy,
        born: time,
        path: [],
      };
      items.push(element.item);
    }
  }
  for (const { body, path } of items) {
    path.push([body.position.x, body.position.y, (body.angle * 180) / Math.PI]);
  }
  Engine.update(engine, STEP);
}

for (const { body, kind } of items) {
  const { x, y } = body.position;
  const inside =
    x > CRATE.edge &&
    x < CRATE.left + CRATE.right - CRATE.edge &&
    y < CRATE.floor;
  if (!inside || body.speed > 0.2) {
    throw new Error(
      `A ${KINDS[kind].key} ${inside ? "still moves" : "left the crate"}: change ARRAYS or SEED.`,
    );
  }
}

/**
 * The steps of a path that the keyframes need: between two of them the
 * vegetable is, at every step, within half a unit and two degrees of the
 * straight way from the one to the other.
 */
const corners = (path) => {
  const fits = (from, to) => {
    for (let at = from + 1; at < to; at++) {
      const part = (at - from) / (to - from);
      const off = (value) =>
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

// ---------------------------------------------------------------------------
// The crate
// ---------------------------------------------------------------------------

const pose = ([x, y, angle]) =>
  `transform:translate(${round(x)}px,${round(y)}px) rotate(${round(angle)}deg)`;

const crateRules = [];
const sprites = new Map();
const vegetables = [];
for (const [index, item] of items.entries()) {
  const id = `k${item.kind}${item.quality}`;
  if (!sprites.has(id)) {
    sprites.set(
      id,
      `<g id="${id}">${produceMarkup(KINDS[item.kind], item.quality, `${id}-`)}</g>`,
    );
  }
  const kept = corners(item.path);
  const frames = kept.map((step, at) => [
    at === 0 ? ["start", item.born] : [item.born + (step * STEP) / 1000],
    pose(item.path[step]),
  ]);
  frames.at(-1)[0].push("end");
  crateRules.push(
    // Without motion a vegetable lies where it came to rest.
    `.m${index}{${pose(item.path.at(-1))};animation-name:m${index}}`,
    keyframes(`m${index}`, frames),
  );
  vegetables.push(
    `<g class="m m${index}"><g class="p p${item.array}"><use href="#${id}" transform="scale(${round(item.scale, 2)}) translate(${round(-item.cx, 2)} ${round(-item.cy, 2)})"/></g></g>`,
  );
}

// A vegetable appears small and grows; it is gone with its crate.
for (const index of arrays.keys()) {
  const born = startOf(index) + DROP;
  crateRules.push(
    `.p${index}{animation-name:p${index}}`,
    keyframes(`p${index}`, [
      [["start", born - AT_ONCE], "opacity:0;transform:scale(0.3)"],
      [
        [born],
        `opacity:1;transform:scale(0.3);animation-timing-function:${EASE_OUT}`,
      ],
      [[born + 0.2, GONE], "opacity:1;transform:scale(1)"],
      [[GONE + AT_ONCE, "end"], "opacity:0;transform:scale(1)"],
    ]),
  );
}

const stageTop = OBJECT_HEIGHT - STAGE_LEAD;
const stageSvg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${stageTop} ${STAGE.width} ${STAGE.height - stageTop}">\n${content}\n</svg>\n`;
const crateStill = stageSvg(`${crateMarkup.back}\n${crateMarkup.front}`);
const crateLoop = stageSvg(`<defs>
<clipPath id="above-floor"><rect x="-240" width="${STAGE.width + 480}" height="${CRATE.floor + 3}"/></clipPath>
${[...sprites.values()].join("\n")}
</defs>
<style>
.crate,.m,.p{animation-duration:${round(LOOP, 2)}s;animation-iteration-count:infinite;animation-timing-function:linear}
/* One loop: the arrays fall into the crate one after the other, as the
   physics of the page lets them fall. The full crate leaves to the right
   and an empty one arrives. */
.crate{animation-name:crate}
${keyframes("crate", [
  [
    ["start", LEAVE],
    `opacity:1;transform:translateX(0);animation-timing-function:${EASE_IN}`,
  ],
  [[GONE], "opacity:0;transform:translateX(170px)"],
  [
    [GONE + AT_ONCE, ARRIVE],
    `opacity:0;transform:translateX(-90px);animation-timing-function:${EASE_OUT}`,
  ],
  [["end"], "opacity:1;transform:translateX(0)"],
])}
${crateRules.join("\n")}
/* Without motion: the full crate. */
@media (prefers-reduced-motion: reduce){.crate,.m,.p{animation:none}}
</style>
<g class="crate">
${crateMarkup.back}
<g clip-path="url(#above-floor)">
${vegetables.join("\n")}
</g>
${crateMarkup.front}
</g>`);

// ---------------------------------------------------------------------------
// The object
// ---------------------------------------------------------------------------

/** The width of a text of the object, in units: a character is 0.6 of its size. */
const widthOfText = (text, size) => text.length * size * 0.6;
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
const span = (name, text) => `<tspan class="${name}">${escape(text)}</tspan>`;

const fieldsOf = (element, typed) => [
  ...(typed ? [["type", `"${element.type}"`]] : []),
  ["quality", `"${element.quality}"`],
  ["size", `"${element.size}"`],
];

const objectRules = [];
const states = [];
for (const [index, { name, typed, elements }] of arrays.entries()) {
  const start = startOf(index);
  const end = index === arrays.length - 1 ? ARRIVE : startOf(index + 1);
  const last = index === arrays.length - 1;
  const lines = [];
  const marks = [];
  const chips = [];

  lines.push(
    `<text x="${TEXT.x}" y="${rowY(0)}">${span("key", `${name}:`)}${span("punct", " [")}</text>`,
  );
  const names = elements.map((_, n) => `o_${name}[${n}].*`);
  const widths = names.map((text) => widthOfText(text, CHIP.size) + CHIP.pad);
  let left =
    PANEL.x +
    PANEL.width / 2 -
    (widths.reduce((sum, width) => sum + width, 0) +
      CHIP.gap * (names.length - 1)) /
      2;
  for (const [n, element] of elements.entries()) {
    const y = rowY(n + 1);
    const fields = fieldsOf(element, typed);
    const text = `{ ${fields.map(([field, value]) => `${field}: ${value}`).join(", ")} },`;
    marks.push(
      `<rect class="mark k${index}" x="${MARK.x}" y="${y - MARK.above}" width="${MARK.width}" height="${MARK.height}" rx="${MARK.radius}"/>`,
    );
    lines.push(
      `<text class="row r${index}" x="${TEXT.x + TEXT.indent}" y="${y}">${span("punct", "{ ")}${fields
        .map(
          ([field, value], at) =>
            span("punct", `${at > 0 ? ", " : ""}${field}: `) +
            span("value", value),
        )
        .join("")}${span("punct", " },")}</text>`,
    );

    // The box name of the element: it leaves the element, waits in the
    // row, then goes to where the vegetable appears.
    const width = widths[n];
    const from = [
      TEXT.x + TEXT.indent + widthOfText(text, TEXT.size) / 2,
      y - 4,
    ];
    const rest = [left + width / 2, CHIP.y];
    left += width + CHIP.gap;
    const to = [CRATE.spawn.x + element.x, CHIP.y];
    const at = ([x, y], scale) =>
      `transform:translate(${round(x)}px,${round(y)}px) scale(${scale})`;
    const id = `c${index}-${n}`;
    objectRules.push(
      `.${id}{animation-name:${id}}`,
      keyframes(id, [
        [
          ["start", start + CHIPS_LEAVE],
          `opacity:0;${at(from, 0.6)};animation-timing-function:${EASE_OUT}`,
        ],
        [
          [start + CHIPS_WAIT],
          `opacity:1;${at(rest, 1)};animation-timing-function:linear`,
        ],
        [
          [start + CHIPS_MEET],
          `opacity:1;${at(rest, 1)};animation-timing-function:${EASE_IN}`,
        ],
        [[start + DROP, "end"], `opacity:0;${at(to, 0.5)}`],
      ]),
    );
    chips.push(
      `<g class="chip ${id}"><rect x="${round(-width / 2)}" y="${-CHIP.height / 2}" width="${round(width)}" height="${CHIP.height}" rx="${CHIP.radius}"/><text y="${CHIP.baseline}" textLength="${round(widthOfText(names[n], CHIP.size))}" lengthAdjust="spacingAndGlyphs">${names[n]}</text></g>`,
    );
  }
  lines.push(
    `<text x="${TEXT.x}" y="${rowY(elements.length + 1)}">${span("punct", "],")}</text>`,
  );
  // The keys that wait: their arrays are closed.
  for (let wait = 1; wait < KEYS; wait++) {
    const waiting = arrays[(index + wait) % arrays.length];
    lines.push(
      `<text class="wait" x="${TEXT.x}" y="${rowY(elements.length + 1 + wait)}">${span("key", `${waiting.name}:`)}${span("punct", " [ \u2026 ],")}</text>`,
    );
  }

  // The list moves on: the lines of a key come up into their place. The
  // first key is there when the loop starts, and comes again at its end.
  const shown = "opacity:1;transform:translateY(0)";
  const hidden = "opacity:0;transform:translateY(0)";
  const rise = `opacity:0;transform:translateY(10px);animation-timing-function:${EASE_OUT}`;
  objectRules.push(
    `.s${index}{animation-name:s${index}}`,
    keyframes(
      `s${index}`,
      index === 0
        ? [
            [["start", end], shown],
            [[end + AT_ONCE, ARRIVE - AT_ONCE], hidden],
            [[ARRIVE], rise],
            [[ARRIVE + 0.35, "end"], shown],
          ]
        : [
            [["start", start - AT_ONCE], hidden],
            [[start], rise],
            [[start + 0.35, end], shown],
            [[end + AT_ONCE, "end"], hidden],
          ],
    ),
    // The elements are marked while their box names are on the way, and
    // turn pale when they are stored.
    `.k${index}{animation-name:k${index}}`,
    keyframes(`k${index}`, [
      [["start", start], "opacity:0"],
      [[start + 0.15, start + DROP], "opacity:1"],
      [[start + DROP + 0.25, "end"], "opacity:0"],
    ]),
    `.r${index}{animation-name:r${index}}`,
    keyframes(`r${index}`, [
      [["start", start + DROP], "opacity:1"],
      [[start + DROP + 0.2, "end"], "opacity:0.45"],
    ]),
  );
  states.push(
    `<g class="state s${index}${last ? " last" : ""}">\n${[...marks, ...lines, ...chips].join("\n")}\n</g>`,
  );
}

const { dark, light } = THEMES;
const objectSvg = (styles, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${STAGE.width} ${OBJECT_VIEW}" xml:space="preserve">
<style>
text{font-family:${FONT};font-size:${TEXT.size}px;white-space:pre}
.panel{fill:${dark.panel};stroke:${dark.panelEdge};stroke-width:2}
.key{fill:${dark.key}}
.punct{fill:${dark.punct}}
.value{fill:${dark.value}}
.wait{opacity:0.7}
.mark{fill:${dark.mark}}
.chip rect{fill:${dark.chip};stroke:${dark.chipEdge};stroke-width:1.5}
.chip text{fill:${dark.chipText};font-size:${CHIP.size}px;text-anchor:middle}
/* The light theme. A browser gives an image the colour scheme of the element
   that shows it, which Starlight sets with its theme; an older browser gives
   it that of the system. */
@media (prefers-color-scheme: light){
.panel{fill:${light.panel};stroke:${light.panelEdge}}
.key{fill:${light.key}}
.punct{fill:${light.punct}}
.value{fill:${light.value}}
.mark{fill:${light.mark}}
.chip rect{fill:${light.chip};stroke:${light.chipEdge}}
.chip text{fill:${light.chipText}}
}
${styles}
</style>
<rect class="panel" x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.width}" height="${panelHeight(3)}" rx="${PANEL.radius}"/>
${content}
</svg>
`;
// The first key, before anything is stored.
const objectStill = objectSvg(".mark,.chip{opacity:0}", states[0]);
const objectLoop = objectSvg(
  `/* Without motion: the last key, stored. */
.state,.mark,.chip{opacity:0}
.last{opacity:1}
.last .row{opacity:0.45}
.state,.mark,.chip,.row{animation-duration:${round(LOOP, 2)}s;animation-iteration-count:infinite;animation-timing-function:linear}
${objectRules.join("\n")}
@media (prefers-reduced-motion: reduce){.state,.mark,.chip,.row{animation:none}}`,
  states.join("\n"),
);

for (const { elements, name } of arrays) {
  if (elements.length !== 3) {
    throw new Error(
      `The array of ${name} must have 3 elements: the panel has one height.`,
    );
  }
}

const write = (name, svg) =>
  writeFile(
    fileURLToPath(new URL(`../src/assets/${name}`, import.meta.url)),
    svg,
  );
await write("hero-object.svg", objectStill);
await write("hero-crate.svg", crateStill);
await write("hero-object-loop.svg", objectLoop);
await write("hero-crate-loop.svg", crateLoop);

const top = Math.min(...items.map(({ body }) => body.bounds.min.y));
console.log(
  `The highest vegetable reaches ${round(CRATE.rim - top)} units above the rim.`,
);
const size = (svg) => `${round(svg.length / 1024)} KB`;
console.log(
  `Wrote hero-object.svg (${size(objectStill)}), hero-crate.svg (${size(crateStill)}), hero-object-loop.svg (${size(objectLoop)}) and hero-crate-loop.svg (${size(crateLoop)}): ${items.length} vegetables in ${arrays.length} arrays; one loop is ${round(LOOP)} s.`,
);
