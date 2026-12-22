// The drawings of the landing page animation: the produce of the logo and
// the crate, as SVG that is turned into bitmaps once and then drawn on the
// canvas.
//
// All sizes are in the units of the stage, which is 480 units wide. A drawing
// of produce has its origin near its middle and is drawn at the scale 1; size L is a little larger.

export type Quality = "A" | "B" | "C";
export type Size = "S" | "M" | "L";
/** A colour set of a drawing. */
export type Variant = Quality;

export const QUALITIES: Quality[] = ["A", "B", "C"];
export const SIZES: Record<Size, number> = { S: 0.72, M: 0.9, L: 1.1 };

type Point = [number, number];

/** The outline that the physics uses. A polygon must be convex. */
export type Shape =
  | { type: "circle"; r: number; cx: number; cy: number }
  | { type: "polygon"; points: Point[] };

interface Palette {
  [name: string]: string;
}

export interface Kind {
  /** The key of the line in the object. */
  key: string;
  /** The bounds of the drawing: x, y, width, height. */
  box: [number, number, number, number];
  shape: Shape;
  /** The least and the most of them in one array. */
  count: [number, number];
  /** How much room one takes: 1 is the largest produce, 0 the smallest. */
  bulk: number;
  /** The colour that the eye sees first. A crate should hold all three. */
  family: "green" | "gold" | "red";
  /** 0 slides, 1 grips. Round produce grips, so it rolls; long produce slides. */
  friction: number;
  /** Whether it falls upright, as a long vegetable, or at any angle. */
  long: boolean;
  palette: Palette;
  draw: (colors: Palette, gloss: number) => string;
}

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

const channels = (hex: string) =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

const mix = (from: string, to: string, amount: number) => {
  const a = channels(from);
  const b = channels(to);
  return `#${a
    .map((value, index) =>
      Math.round(value + (b[index] - value) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

// What a quality does to the colours of the logo: A keeps them, B is a
// little paler, C a little more. The steps are small, so that a crate of
// mixed qualities still looks like one harvest.
const GRADES: Record<
  Variant,
  { toward: string; amount: number; gloss: number }
> = {
  A: { toward: "#000000", amount: 0, gloss: 1 },
  B: { toward: "#f3e2a2", amount: 0.13, gloss: 1 },
  C: { toward: "#cdd0a4", amount: 0.26, gloss: 0.9 },
};

const grade = (palette: Palette, variant: Variant) => {
  const { toward, amount } = GRADES[variant];
  return Object.fromEntries(
    Object.entries(palette).map(([name, color]) => [
      name,
      mix(color, toward, amount),
    ]),
  );
};

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

const n = (value: number) => +value.toFixed(2);

/** A smooth closed curve through the points. */
const smooth = (points: Point[]) => {
  const at = (index: number) => points[(index + points.length) % points.length];
  let path = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let index = 0; index < points.length; index++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((step) => at(index + step));
    path += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(
      p2[0] - (p3[0] - p1[0]) / 6,
    )} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return `${path}z`;
};

/** A stripe of a watermelon: a line from pole to pole with a wavy edge. */
const stripe = (longitude: number, r: number) => {
  const left: Point[] = [];
  const right: Point[] = [];
  const steps = 10;
  for (let step = 0; step <= steps; step++) {
    const y = -r + (2 * r * step) / steps;
    const reach = Math.sqrt(Math.max(0, r * r - y * y));
    const x = longitude * reach;
    // Narrow at the poles and toward the sides, and wider at every other step.
    const half =
      r *
      (step % 2 ? 0.135 : 0.065) *
      (0.3 + (0.7 * reach) / r) *
      (0.45 + 0.55 * Math.sqrt(1 - longitude * longitude));
    left.push([x - half, y]);
    right.unshift([x + half, y]);
  }
  return smooth([...left, ...right]);
};

const ellipse = (rx: number, ry: number, steps = 18): Point[] =>
  Array.from({ length: steps }, (_, step) => {
    const angle = (2 * Math.PI * step) / steps;
    return [rx * Math.cos(angle), ry * Math.sin(angle)];
  });

/** An upright capsule: a half circle at each end. */
const capsule = (half: number, top: number, bottom: number): Point[] => {
  const points: Point[] = [];
  const steps = 5;
  for (let step = 0; step <= steps; step++) {
    const angle = Math.PI + (Math.PI * step) / steps;
    points.push([half * Math.cos(angle), top + half + half * Math.sin(angle)]);
  }
  for (let step = 0; step <= steps; step++) {
    const angle = (Math.PI * step) / steps;
    points.push([
      half * Math.cos(angle),
      bottom - half + half * Math.sin(angle),
    ]);
  }
  return points;
};

const WHITE = "#ffffff";

// ---------------------------------------------------------------------------
// The produce
// ---------------------------------------------------------------------------

const kernels = (kernel: string, light: string) => {
  let out = "";
  for (let row = 0; row < 13; row++) {
    const y = -47 + row * 7.4;
    for (let x = -18 + (row % 2 ? 3.6 : 0); x < 16; x += 7.2) {
      out += `<rect x="${n(x)}" y="${n(y)}" width="6.2" height="6.4" rx="2.6" fill="${kernel}"/><rect x="${n(
        x + 1,
      )}" y="${n(y + 1)}" width="2.6" height="1.8" rx="0.9" fill="${light}"/>`;
    }
  }
  return out;
};

const ring = (count: number, radius: number, r: number, turn: number) =>
  Array.from({ length: count }, (_, index) => {
    const angle = turn + (2 * Math.PI * index) / count;
    return `<circle cx="${n(radius * Math.cos(angle))}" cy="${n(radius * Math.sin(angle))}" r="${r}"/>`;
  }).join("");

export const KINDS: Kind[] = [
  {
    key: "watermelon",
    box: [-44, -62, 88, 106],
    shape: { type: "circle", r: 40, cx: 0, cy: 0 },
    count: [2, 3],
    bulk: 1,
    family: "green",
    friction: 0.6,
    long: false,
    palette: { light: "#7cb45c", dark: "#3c6c3c" },
    draw: (c, gloss) => `
      <defs><clipPath id="body"><circle r="40"/></clipPath></defs>
      <path d="M-3-37C-5-50 3-59 14-58c4 0.4 4.500 5 0.5 5.500C8-52 5-46 6-36z" fill="${c.dark}"/>
      <circle r="40" fill="${c.light}"/>
      <g clip-path="url(#body)">
        ${[-0.86, -0.5, -0.08, 0.36, 0.74]
          .map(
            (longitude) =>
              `<path d="${stripe(longitude, 40)}" fill="${c.dark}"/>`,
          )
          .join("")}
        <path d="M14-42C46-26 48 20 16 42c36-8 46-68-2-84z" fill="${c.dark}" opacity="0.3"/>
        <ellipse cx="-17" cy="-19" rx="6.500" ry="15" transform="rotate(38 -17 -19)" fill="${WHITE}" opacity="${n(0.38 * gloss)}"/>
      </g>`,
  },
  {
    key: "pumpkin",
    box: [-50, -62, 100, 102],
    shape: { type: "polygon", points: ellipse(47, 36) },
    count: [2, 3],
    bulk: 1,
    family: "gold",
    friction: 0.6,
    long: false,
    palette: {
      base: "#e89e30",
      deep: "#d9772a",
      stem: "#3c6c3c",
      stemLight: "#5c9a4a",
    },
    draw: (c, gloss) => `
      <defs><clipPath id="side"><ellipse cx="29" cy="2" rx="18" ry="31"/></clipPath></defs>
      <ellipse cx="-13" cy="-27" rx="15" ry="10" fill="${c.deep}"/>
      <ellipse cx="13" cy="-27" rx="15" ry="10" fill="${c.deep}"/>
      <g fill="${c.base}">
        <ellipse cx="-29" cy="2" rx="18" ry="31"/>
        <ellipse cx="29" cy="2" rx="18" ry="31"/>
        <ellipse cx="-15" cy="1" rx="17" ry="35"/>
        <ellipse cx="15" cy="1" rx="17" ry="35"/>
        <ellipse cy="1" rx="15" ry="36"/>
      </g>
      <path d="M32-30C54-12 52 22 32 34c9-19 9-44 0-64z" fill="${c.deep}" opacity="0.6" clip-path="url(#side)"/>
      <g fill="none" stroke="${c.deep}" stroke-width="3" stroke-linecap="round">
        <path d="M-13-33C-20-14-20 16-13 35"/>
        <path d="M13-33C20-14 20 16 13 35"/>
        <path d="M-28-28C-37-12-37 14-29 31"/>
        <path d="M28-28C37-12 37 14 29 31"/>
      </g>
      <g fill="none" stroke="${WHITE}" stroke-width="5" stroke-linecap="round" opacity="${n(0.36 * gloss)}">
        <path d="M-38-10c-2 7-2 14-1 20"/>
        <path d="M-22-17c-3 9-3 19-1 27"/>
      </g>
      <ellipse cy="-30" rx="14" ry="5.500" fill="${c.stem}"/>
      <path d="M-10-29C-6-36-3-46 2-58l11 3C9-47 9-38 11-29z" fill="${c.stem}"/>
      <path d="M4-53C2-46 0-40-2-34" fill="none" stroke="${c.stemLight}" stroke-width="2.500" stroke-linecap="round"/>`,
  },
  {
    key: "apple",
    box: [-30, -34, 58, 60],
    shape: { type: "circle", r: 21.5, cx: 0, cy: 1 },
    count: [3, 3],
    bulk: 0.3,
    family: "red",
    friction: 0.6,
    long: false,
    palette: {
      base: "#dc4444",
      deep: "#b83640",
      leaf: "#7cb45c",
      leafDark: "#5c9a4a",
      stem: "#7a4428",
    },
    draw: (c, gloss) => `
      <defs><clipPath id="body"><path d="M0-15C7-23 23-20 23-2 23 13 13 23 0 23S-23 13-23-2c0-18 16-21 23-13z"/></clipPath></defs>
      <path d="M-2-21C-9-33-22-33-27-26c6 8 17 9 25 5z" fill="${c.leaf}"/>
      <path d="M-3-22c-7-4-15-5-22-4" fill="none" stroke="${c.leafDark}" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M0-15C7-23 23-20 23-2 23 13 13 23 0 23S-23 13-23-2c0-18 16-21 23-13z" fill="${c.base}"/>
      <g clip-path="url(#body)">
        <path d="M9-21C31-12 29 16 6 24c14-10 16-30 3-45z" fill="${c.deep}" opacity="0.85"/>
        <ellipse cy="-14.500" rx="7" ry="2.600" fill="${c.deep}"/>
        <ellipse cx="-12" cy="-3" rx="3.400" ry="8" transform="rotate(18 -12 -3)" fill="${WHITE}" opacity="${n(0.42 * gloss)}"/>
      </g>
      <path d="M0-14C-1-21 1-27 4-31" fill="none" stroke="${c.stem}" stroke-width="3.200" stroke-linecap="round"/>`,
  },
  {
    key: "corn",
    box: [-18, -53, 36, 111],
    shape: { type: "polygon", points: capsule(15.5, -51, 50) },
    count: [2, 3],
    bulk: 0.65,
    family: "gold",
    friction: 0.001,
    long: true,
    palette: {
      kernel: "#fccc44",
      kernelLight: "#fde58c",
      gap: "#dc9a2c",
      stalk: "#7cb45c",
    },
    draw: (c, gloss) => `
      <defs><clipPath id="cob"><path d="M0-51C9-51 15.500-39 15.500-22V32C15.500 44 8 50 0 50S-15.500 44-15.500 32V-22C-15.500-39-9-51 0-51z"/></clipPath></defs>
      <path d="M-5 46h10l-1.5 10h-7z" fill="${c.stalk}"/>
      <path d="M0-51C9-51 15.500-39 15.500-22V32C15.500 44 8 50 0 50S-15.500 44-15.500 32V-22C-15.500-39-9-51 0-51z" fill="${c.gap}"/>
      <g clip-path="url(#cob)">
        ${kernels(c.kernel, c.kernelLight)}
        <path d="M7-52h10V52H7c5-32 5-72 0-104z" fill="${c.gap}" opacity="0.28"/>
        <path d="M-9-40c-2 12-2 26-1 38" fill="none" stroke="${WHITE}" stroke-width="3" stroke-linecap="round" opacity="${n(0.3 * gloss)}"/>
      </g>
      <path d="M-10 45Q0 50 10 45" fill="none" stroke="${c.gap}" stroke-width="2" stroke-linecap="round" opacity="0.5"/>`,
  },
  {
    key: "zucchini",
    box: [-17, -63, 34, 114],
    shape: { type: "polygon", points: capsule(12.5, -47, 46) },
    count: [2, 3],
    bulk: 0.6,
    family: "green",
    friction: 0.001,
    long: true,
    palette: {
      base: "#4d8a45",
      deep: "#3c6c3c",
      light: "#7cb45c",
      stem: "#7cb45c",
      stemLight: "#a9d08e",
    },
    draw: (c, gloss) => `
      <defs><clipPath id="body"><path d="M-11-42C-11-49 11-49 11-42L13 34C13 49-13 49-13 34z"/></clipPath></defs>
      <path d="M-6.500-45-5-56C-5-60 5-60 5-56L6.500-45z" fill="${c.stem}"/>
      <path d="M-5-56C-5-60 5-60 5-56c-3 1.500-7 1.500-10 0z" fill="${c.stemLight}"/>
      <path d="M-11-42C-11-49 11-49 11-42L13 34C13 49-13 49-13 34z" fill="${c.base}"/>
      <g clip-path="url(#body)" fill="none" stroke-linecap="round">
        <path d="M5-50h10v100H5c5-30 5-68 0-100z" fill="${c.deep}" opacity="0.7"/>
        <path d="M-6-34C-7.500-12-7.500 12-6 34" stroke="${c.light}" stroke-width="3.600" opacity="${n(0.5 + 0.4 * gloss)}"/>
        <path d="M-1-38c-1 22-1 46 0 72" stroke="${c.light}" stroke-width="1.200" opacity="0.5"/>
      </g>`,
  },
  {
    key: "cucumber",
    box: [-14, -46, 28, 92],
    shape: { type: "polygon", points: capsule(11, -43, 43) },
    count: [3, 3],
    bulk: 0.4,
    family: "green",
    friction: 0.001,
    long: true,
    palette: { base: "#5c9a4a", deep: "#3c6c3c", light: "#9ccf86" },
    draw: (c, gloss) => `
      <defs><clipPath id="body"><path d="M0-43C7-43 11-37 11-30V30C11 37 7 43 0 43S-11 37-11 30V-30C-11-37-7-43 0-43z"/></clipPath></defs>
      <path d="M0-43C7-43 11-37 11-30V30C11 37 7 43 0 43S-11 37-11 30V-30C-11-37-7-43 0-43z" fill="${c.base}"/>
      <g clip-path="url(#body)">
        <path d="M4-44h9v88H4c4-28 4-60 0-88z" fill="${c.deep}" opacity="0.55"/>
        <g fill="${c.light}">
          ${(
            [
              [-5, -30],
              [3, -23],
              [-2, -12],
              [6, -5],
              [-6, 4],
              [2, 12],
              [-3, 22],
              [5, 30],
              [-7, -19],
              [7, 20],
            ] as Point[]
          )
            .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500"/>`)
            .join("")}
        </g>
        <path d="M-6-35v9M-6.500-3V8M-1 27v7" fill="none" stroke="${c.light}" stroke-width="1.600" stroke-linecap="round" opacity="${n(0.4 + 0.4 * gloss)}"/>
      </g>`,
  },
  {
    key: "carrot",
    box: [-18, -68, 36, 112],
    shape: {
      type: "polygon",
      points: [
        [-11, -36],
        [11, -36],
        [9, 0],
        [2, 40],
        [-2, 40],
        [-9, 0],
      ],
    },
    count: [3, 3],
    bulk: 0.4,
    family: "gold",
    friction: 0.001,
    long: true,
    palette: {
      base: "#e8872f",
      deep: "#cf6a1f",
      leaf: "#5c9a4a",
      leafDark: "#3c6c3c",
    },
    draw: (c, gloss) => `
      <defs><clipPath id="body"><path d="M-11-30C-11-38 11-38 11-30 10-6 5 22 0 40-5 22-10-6-11-30z"/></clipPath></defs>
      <path d="M-2-35C-8-47-12-54-15-62c8 4 13 12 16 26z" fill="${c.leafDark}"/>
      <path d="M2-35C8-47 12-54 15-62c-8 4-13 12-16 26z" fill="${c.leaf}"/>
      <path d="M-2-36C-4-49-2-59 1-66c4 8 5 19 3 30z" fill="${c.leaf}"/>
      <path d="M-11-30C-11-38 11-38 11-30 10-6 5 22 0 40-5 22-10-6-11-30z" fill="${c.base}"/>
      <g clip-path="url(#body)" fill="none" stroke-linecap="round">
        <path d="M4-38h9V4L1 42c5-26 6-54 3-80z" fill="${c.deep}" opacity="0.6"/>
        <g stroke="${c.deep}" stroke-width="1.600">
          <path d="M-9-23c3 1 5 1 7 0"/>
          <path d="M2-11c2 1 4 1 6 0"/>
          <path d="M-6 1c2 1 3 1 5 0"/>
          <path d="M0 14c1 1 2 1 4 0"/>
        </g>
        <path d="M-6-30c0 9 1 18 2 26" stroke="${WHITE}" stroke-width="2.600" opacity="${n(0.34 * gloss)}"/>
      </g>`,
  },
  {
    key: "cherry",
    box: [-14, -32, 38, 46],
    shape: { type: "circle", r: 11, cx: 0, cy: 0 },
    count: [3, 3],
    bulk: 0,
    family: "red",
    friction: 0.6,
    long: false,
    palette: {
      base: "#dc4444",
      deep: "#ad2f3b",
      leaf: "#7cb45c",
      stem: "#7a4428",
    },
    draw: (c, gloss) => `
      <defs><clipPath id="body"><circle r="11"/></clipPath></defs>
      <path d="M0-10C0-18 3-24 8-28" fill="none" stroke="${c.stem}" stroke-width="1.800" stroke-linecap="round"/>
      <path d="M8-28c4-5 11-5 13-1-4 4-9 4.500-13 1z" fill="${c.leaf}"/>
      <circle r="11" fill="${c.base}"/>
      <g clip-path="url(#body)">
        <path d="M5-11C17-6 16 8 3 12c7-7 8-16 2-23z" fill="${c.deep}" opacity="0.85"/>
        <ellipse cx="-4.500" cy="-4" rx="2" ry="3.600" transform="rotate(25 -4.500 -4)" fill="${WHITE}" opacity="${n(0.5 * gloss)}"/>
      </g>`,
  },
  {
    key: "lettuce",
    box: [-36, -36, 72, 72],
    shape: { type: "circle", r: 31, cx: 0, cy: 0 },
    count: [2, 3],
    bulk: 0.7,
    family: "green",
    friction: 0.6,
    long: false,
    palette: {
      base: "#7cb45c",
      deep: "#5c9a4a",
      heart: "#a9d08e",
      vein: "#d6ebc6",
    },
    draw: (c, gloss) => `
      <g fill="${c.base}">${ring(9, 22, 11, 0.2)}<circle r="24"/></g>
      <path d="M20-24C38-8 32 24 8 33c22-8 28-36 12-57z" fill="${c.deep}" opacity="0.4"/>
      <g fill="${c.deep}" opacity="0.6">${ring(7, 12, 8, 0.6)}<circle r="12"/></g>
      <circle cy="-1" r="7.500" fill="${c.heart}"/>
      <g fill="none" stroke="${c.vein}" stroke-linecap="round" opacity="${n(0.55 + 0.4 * gloss)}">
        <path d="M0 27C-1 10 0-6 0-20" stroke-width="2.800"/>
        <g stroke-width="1.600">
          <path d="M0 15C-8 11-14 5-18-2"/>
          <path d="M0 15C8 11 14 5 18-2"/>
          <path d="M0 3C-6-1-10-7-12-14"/>
          <path d="M0 3C6-1 10-7 12-14"/>
        </g>
      </g>`,
  },
];

// ---------------------------------------------------------------------------
// The crate, as the logo draws it. Its position is that of the stage.
// ---------------------------------------------------------------------------

/**
 * The crate is drawn for a stage of 480 by 480 and stands this much lower,
 * so that there is room above it for the object (layout.ts) and for a heap.
 */
const DOWN = 58;

/** The stage, in its units. The image of the hero has this shape. */
export const STAGE = { width: 480, height: 480 + DOWN };

export const CRATE = {
  /** The bounds of the two drawings below. */
  box: [28, 221 + DOWN, 424, 254] as [number, number, number, number],
  /** The left end of the planks. The right end mirrors it. */
  edge: 30,
  /** The top of the posts. */
  top: 223 + DOWN,
  /** The inside: where the produce lies. */
  left: 103,
  right: 376,
  rim: 229 + DOWN,
  floor: 462 + DOWN,
  /** Where produce appears, above the crate: in the row of the box names. */
  spawn: { x: 240, y: 173 },
};

const SLATS = [229, 317, 405];

/**
 * Behind the produce: the ends of the back slats, outside the posts. The
 * inside has no colour of its own: the page shows between the slats, on a
 * light page and on a dark one.
 */
const crateBack = `
  <g fill="#b43c24">${[44, 410].flatMap((x) => [290, 378].map((y) => `<rect x="${x}" y="${y}" width="26" height="27"/>`)).join("")}</g>`;

/** In front of the produce: the slats, the posts and the rivets. */
const crateFront = `
  <g fill="#db5133">${SLATS.map((y) => `<rect x="30" y="${y}" width="420" height="61" rx="8"/>`).join("")}</g>
  <g fill="#ec7454">${SLATS.map((y) => `<rect x="38" y="${y}" width="404" height="5" rx="2.500"/>`).join("")}</g>
  <g fill="#b43c24">${[97, 376].flatMap((x) => SLATS.map((y) => `<rect x="${x}" y="${y}" width="6" height="61"/>`)).join("")}</g>
  <g fill="#263341">
    <rect x="64" y="223" width="33" height="250" rx="4"/>
    <rect x="382" y="223" width="33" height="250" rx="4"/>
  </g>
  <g fill="#e4a433">${[80.5, 398.5].flatMap((x) => SLATS.map((y) => `<circle cx="${x}" cy="${y + 31}" r="4.500"/>`)).join("")}</g>`;

// ---------------------------------------------------------------------------
// Bitmaps
// ---------------------------------------------------------------------------

/** A drawing as a bitmap. `scale` is its pixels for each unit. */
export interface Bitmap {
  image: HTMLCanvasElement;
  box: [number, number, number, number];
}

/** A drawing as an SVG document of `scale` pixels for each unit. */
const svgDocument = (
  body: string,
  [x, y, width, height]: [number, number, number, number],
  scale: number,
) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${Math.ceil(width * scale)}" height="${Math.ceil(height * scale)}">${body}</svg>`;

/** One vegetable in one colour set, as an SVG document. */
export const produceSvg = (kind: Kind, variant: Variant, scale: number) =>
  svgDocument(
    kind.draw(grade(kind.palette, variant), GRADES[variant].gloss),
    kind.box,
    scale,
  );

const lowered = (body: string) =>
  `<g transform="translate(0 ${DOWN})">${body}</g>`;

/** The crate as SVG, in the units of the stage: what is behind the produce, and in front. */
export const crateMarkup = {
  back: lowered(crateBack),
  front: lowered(crateFront),
};

/**
 * One vegetable in one colour set as SVG, for a document that holds more
 * than one drawing: `prefix` keeps the names in it apart.
 */
export const produceMarkup = (kind: Kind, variant: Variant, prefix: string) =>
  kind
    .draw(grade(kind.palette, variant), GRADES[variant].gloss)
    .replace(/\b(id="|url\(#)/g, `$1${prefix}`);

/** The crate as two SVG documents: what is behind the produce, and in front. */
export const crateSvg = (scale: number) => ({
  back: svgDocument(crateMarkup.back, CRATE.box, scale),
  front: svgDocument(crateMarkup.front, CRATE.box, scale),
});

const bitmap = async (
  svg: string,
  box: [number, number, number, number],
  scale: number,
): Promise<Bitmap> => {
  const pixels = [Math.ceil(box[2] * scale), Math.ceil(box[3] * scale)];
  const source = new Image();
  source.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await source.decode();
  const image = document.createElement("canvas");
  [image.width, image.height] = pixels;
  image.getContext("2d")!.drawImage(source, 0, 0, pixels[0], pixels[1]);
  return { image, box };
};

export interface Sprites {
  produce: (kind: number, variant: Variant) => Bitmap;
  crateBack: Bitmap;
  crateFront: Bitmap;
}

const VARIANTS: Variant[] = QUALITIES;

/** Draws every bitmap. `scale` is the pixels for each unit of the stage. */
export const renderSprites = async (scale: number): Promise<Sprites> => {
  // Produce is drawn at its largest size, and scaled down for the others.
  const large = scale * SIZES.L;
  const crate = crateSvg(scale);
  const [back, front, ...produce] = await Promise.all([
    bitmap(crate.back, CRATE.box, scale),
    bitmap(crate.front, CRATE.box, scale),
    ...KINDS.flatMap((kind) =>
      VARIANTS.map((variant) =>
        bitmap(produceSvg(kind, variant, large), kind.box, large),
      ),
    ),
  ]);
  return {
    produce: (kind, variant) =>
      produce[kind * VARIANTS.length + VARIANTS.indexOf(variant)],
    crateBack: back,
    crateFront: front,
  };
};
