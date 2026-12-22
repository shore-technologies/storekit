/**
 * How the Justification page writes its numbers. The page uses these when the
 * site is built, and the script of the ALGO price slider uses them in the
 * browser, so both write a figure in the same way.
 */

export const MICROALGOS_PER_ALGO = 1_000_000;

/** US dollars with two decimals, or two significant digits below one cent. */
export const usd = (value: number) => {
  if (!(value > 0)) return "$0";
  if (value >= 0.01) {
    return `$${value.toLocaleString("en", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  const digits = Math.min(20, 1 - Math.floor(Math.log10(value)));
  return `$${value.toFixed(digits)}`;
};

/** A quoted price in US dollars: every digit that the provider writes, at least two decimals. */
export const price = (value: number) =>
  `$${value.toLocaleString("en", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })}`;

export const count = (value: number) => value.toLocaleString("en");

/** MicroAlgos in US dollars at a price of one ALGO. */
export const microAlgosToUsd = (microAlgos: number, usdPerAlgo: number) =>
  (microAlgos / MICROALGOS_PER_ALGO) * usdPerAlgo;

export type Rounding = "round" | "floor" | "ceil";

/**
 * A count of two significant digits or more: whole above ten, one decimal
 * below ten, two below one.
 */
export const ratio = (value: number, rounding: Rounding = "round") => {
  if (!Number.isFinite(value)) return "0";
  const step = value >= 10 ? 1 : value >= 1 ? 10 : 100;
  return count(Math[rounding](value * step) / step);
};
