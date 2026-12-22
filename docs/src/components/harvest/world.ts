// The bodies of the landing page animation: the crate and the produce, as
// the physics sees them. The animation (engine.ts) simulates them in the
// page; scripts/render-hero.mjs simulates them once, for the image that
// stands in for the animation.
import Matter from "matter-js";
import { CRATE, KINDS, SIZES, type Size } from "./sprites";

const { Bodies, Body, Vertices } = Matter;

/** The solver of the engine. The bodies never sleep: a heap that sleeps does not let go of what should roll off it. */
export const SOLVER = { positionIterations: 10, velocityIterations: 6 };
/** The scale of the gravity, for a stage of one pixel for each unit. */
export const GRAVITY = 0.0012;

/** Where the stage is in the world: a point of it, and the pixels for one of its units. */
export interface Frame {
  x: (units: number) => number;
  y: (units: number) => number;
  unit: number;
}

/** A number between the two, at random. */
export type Random = (from: number, to: number) => number;

/**
 * The floor and the two sides of the crate. A side reaches from the
 * inside to the ends of the planks, so produce is outside the crate only
 * when it has left the planks. Its top has a low peak over the post and
 * hardly any friction: what lands on it rolls or slides in or out.
 */
export const crateWalls = (frame: Frame): Matter.Body[] => {
  const thick = CRATE.left - CRATE.edge;
  const deep = 160;
  const side = (mirror: boolean) => {
    const points = [
      [CRATE.left, CRATE.rim + 2],
      [CRATE.left, CRATE.floor + 8],
      [CRATE.edge, CRATE.floor + 8],
      [CRATE.edge, CRATE.rim + 1],
      [CRATE.left - 23, CRATE.rim - 9],
      [CRATE.left - 6, CRATE.rim - 4],
    ].map(([x, y]) => ({
      x: frame.x(mirror ? CRATE.left + CRATE.right - x : x),
      y: frame.y(y),
    }));
    const middle = Vertices.centre(points);
    return Bodies.fromVertices(middle.x, middle.y, [points], {
      isStatic: true,
      friction: 0.02,
    });
  };
  return [
    Bodies.rectangle(
      frame.x((CRATE.left + CRATE.right) / 2),
      frame.y(CRATE.floor + deep / 2),
      (CRATE.right - CRATE.left + 2 * thick) * frame.unit,
      deep * frame.unit,
      { isStatic: true, friction: 0.3 },
    ),
    side(false),
    side(true),
  ];
};

/**
 * One vegetable as it appears, at a point of the world: its body, the
 * pixels for one unit of its drawing, and the middle of its shape in the
 * units of its drawing. It falls with a little speed and a little turn.
 */
export const produceBody = (
  kindIndex: number,
  size: Size,
  x: number,
  y: number,
  unit: number,
  random: Random,
) => {
  const kind = KINDS[kindIndex];
  const scale = unit * SIZES[size];
  const options = {
    friction: kind.friction,
    frictionStatic: 0.2,
    frictionAir: 0.006,
    restitution: kind.long ? 0.12 : 0.28,
    angle: kind.long ? random(-0.4, 0.4) : random(-0.7, 0.7),
  };
  let body: Matter.Body;
  let cx: number;
  let cy: number;
  if (kind.shape.type === "circle") {
    ({ cx, cy } = kind.shape);
    body = Bodies.circle(x, y, kind.shape.r * scale, options);
  } else {
    const points = kind.shape.points.map(([px, py]) => ({
      x: px * scale,
      y: py * scale,
    }));
    const middle = Vertices.centre(points);
    cx = middle.x / scale;
    cy = middle.y / scale;
    body = Bodies.fromVertices(x, y, [points], options);
  }
  Body.setVelocity(body, {
    x: random(-0.5, 0.5) * unit,
    y: random(0, 0.6) * unit,
  });
  Body.setAngularVelocity(body, random(-0.04, 0.04));
  return { body, scale, cx, cy };
};
