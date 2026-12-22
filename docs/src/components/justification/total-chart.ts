import {
  type Scenario,
  duration,
  hostingNote,
  totalSeries,
  usdTick,
} from "@/data/justification";
import { usd } from "@/data/justification-format";

/**
 * The one chart of the Justification page, as markup: the total cost of each
 * option over the length of time of a scenario, on a logarithmic dollar axis.
 * `CostComparison.astro` writes it when the site is built, and its script
 * writes it again in the browser when the reader moves a control, so both
 * draw the same chart.
 */

const WIDTH = 720;
const HEIGHT = 360;
const MARGIN = { top: 14, right: 18, bottom: 34, left: 64 };
const PLOT_WIDTH = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = HEIGHT - MARGIN.top - MARGIN.bottom;
/** Every how many points the horizontal axis has a label. */
const X_LABEL_EVERY = 3;

const round = (value: number) => Math.round(value * 10) / 10;

export const renderTotalChart = (scenario: Scenario) => {
  const series = totalSeries(scenario);
  const values = series
    .flatMap((entry) => entry.points.map((point) => point.y))
    .filter((value) => value > 0);
  const yMin = Math.floor(Math.log10(Math.min(...values)));
  const yMax = Math.max(yMin + 1, Math.ceil(Math.log10(Math.max(...values))));

  const px = (months: number) =>
    MARGIN.left + (months / scenario.months) * PLOT_WIDTH;
  const py = (value: number) =>
    MARGIN.top +
    PLOT_HEIGHT -
    ((Math.log10(Math.max(value, 10 ** yMin)) - yMin) / (yMax - yMin)) *
      PLOT_HEIGHT;

  const grid = Array.from({ length: yMax - yMin + 1 }, (_, index) => {
    const value = 10 ** (yMin + index);
    const y = round(py(value));
    return `<line class="grid" x1="${MARGIN.left}" x2="${WIDTH - MARGIN.right}" y1="${y}" y2="${y}"/><text class="tick" x="${MARGIN.left - 8}" y="${y + 4}" text-anchor="end">${usdTick(value)}</text>`;
  }).join("");

  const xLabels = series[0].points
    .filter((_, index) => (index + 1) % X_LABEL_EVERY === 0)
    .map(
      (point) =>
        `<text class="tick" x="${round(px(point.x))}" y="${HEIGHT - MARGIN.bottom + 18}" text-anchor="middle">${duration(point.x)}</text>`,
    )
    .join("");

  const lines = series
    .map((entry) => {
      const path = entry.points
        .map((point) => `${round(px(point.x))},${round(py(point.y))}`)
        .join(" ");
      const dots = entry.points
        .map(
          (point) =>
            `<circle class="dot" cx="${round(px(point.x))}" cy="${round(py(point.y))}" r="3"><title>${entry.name}: ${usd(point.y)} after ${duration(point.x)}</title></circle>`,
        )
        .join("");
      return `<g class="series ${entry.id}" style="color: ${entry.color}"><polyline class="line" points="${path}"/>${dots}</g>`;
    })
    .join("");

  const legend = series
    .map(
      (entry) =>
        `<li><span class="swatch" style="background: ${entry.color}"></span><span>${entry.name}</span><strong>${usd(entry.points.at(-1)!.y)}</strong></li>`,
    )
    .join("");

  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Total cost of each option over ${duration(scenario.months)}, in US dollars on a logarithmic axis">${grid}${xLabels}<line class="axis" x1="${MARGIN.left}" x2="${WIDTH - MARGIN.right}" y1="${HEIGHT - MARGIN.bottom}" y2="${HEIGHT - MARGIN.bottom}"/>${lines}</svg><ul class="legend">${legend}</ul><figcaption>${hostingNote(scenario)}</figcaption>`;
};
